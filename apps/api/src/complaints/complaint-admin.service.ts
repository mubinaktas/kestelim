import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import type { Role } from '../auth/auth.types';
import { assertUnitAccess, hasAllUnitsAccess, Principal, unitFilter } from '../authz';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { normalizeTrMobile } from '../common/phone';
import { moderateText } from './moderation/text-moderator';
import { canStaffTransition, isOpen } from './complaint-status';
import { ComplaintNotifier } from './complaint-notifier';
import { CitizenContact, ComplaintPatch, ComplaintRepository, ModerationView } from './complaint.repositories';
import { COMPLAINT_TEXTS_TR } from './complaint.texts.tr';
import { ComplaintMediaService, MediaView, UploadedFile } from './media/complaint-media.service';
import type {
  ComplaintChannel,
  ComplaintEventRecord,
  ComplaintKind,
  ComplaintPriority,
  ComplaintRecord,
  ComplaintStatus,
  NewComplaintEvent,
} from './complaint.types';

/** Panel roles that work complaints at all (unit-scoped unless ADMIN/SUPER_ADMIN). */
export const COMPLAINT_STAFF_ROLES: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
/** Moving between units, priority, moderation and merging (docs/KARARLAR.md K-044). */
export const COMPLAINT_MANAGER_ROLES: readonly Role[] = ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

export interface InboxQuery {
  moderation: ModerationView;
  status?: ComplaintStatus;
  categoryId?: string;
  neighborhoodId?: string;
  priority?: ComplaintPriority;
  slaBreached?: boolean;
  q?: string;
  page: number;
  pageSize: number;
}

export interface StaffComplaintDetail {
  complaint: ComplaintRecord;
  events: ComplaintEventRecord[];
  media: MediaView[];
  citizen: CitizenContact | null;
  /** Panel accounts that acted in `events` (id → name); anyone else is a citizen or the system. */
  staffNames: Map<string, string | null>;
}

export interface OnBehalfInput {
  channel: Exclude<ComplaintChannel, 'APP'>;
  kind: ComplaintKind;
  categoryId: string;
  title: string;
  description: string;
  neighborhoodId?: string;
  lat?: number;
  lng?: number;
  addressText?: string;
  contactName?: string;
  contactPhone?: string;
}

const HOUR_MS = 3_600_000;

function isManager(p: Principal): boolean {
  return COMPLAINT_MANAGER_ROLES.includes(p.role);
}

@Injectable()
export class ComplaintAdminService {
  constructor(
    private readonly repo: ComplaintRepository,
    private readonly clock: Clock,
    private readonly notifier: ComplaintNotifier,
    @Optional() private readonly media?: ComplaintMediaService,
  ) {}

  async inbox(p: Principal, q: InboxQuery): Promise<{ items: ComplaintRecord[]; total: number }> {
    // Flagged / hidden complaints are for moderators only; plain staff see approved work.
    if (q.moderation !== 'VISIBLE' && !isManager(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    return this.repo.listForStaff(
      {
        unitIds: unitFilter(p),
        includeUnassigned: hasAllUnitsAccess(p),
        moderation: q.moderation,
        status: q.status,
        categoryId: q.categoryId,
        neighborhoodId: q.neighborhoodId,
        priority: q.priority,
        slaBreachedAt: q.slaBreached ? this.clock.now() : undefined,
        q: q.q,
      },
      { skip: (q.page - 1) * q.pageSize, take: q.pageSize },
    );
  }

  async detail(p: Principal, id: string): Promise<StaffComplaintDetail> {
    return this.build(await this.load(p, id));
  }

  /** After a successful change: the caller may no longer be in scope (moved to another unit). */
  private async build(complaint: ComplaintRecord): Promise<StaffComplaintDetail> {
    const id = complaint.id;
    const [events, citizen, media] = await Promise.all([
      this.repo.listEvents(id, { citizenVisibleOnly: false }),
      complaint.userId ? this.repo.citizenContact(complaint.userId) : Promise.resolve(null),
      this.media ? this.media.views(id) : Promise.resolve([]),
    ]);
    const staffNames = await this.repo.staffNames([...new Set(events.flatMap((e) => (e.actorId ? [e.actorId] : [])))]);
    return { complaint, events, media, citizen, staffNames };
  }

  /**
   * "Vatandaş adına şikayet girişi" (CLAUDE.md §9): a phone call or a visit typed in by staff.
   * If the caller's mobile number belongs to an app account, the complaint is linked to it (they
   * can follow it in the app); otherwise name/phone are kept on the complaint for call-backs only.
   * No account is ever created on someone's behalf (KVKK: no consent was given in the app).
   */
  async createOnBehalf(
    p: Principal,
    input: OnBehalfInput,
    idempotencyKey: string,
  ): Promise<{ detail: StaffComplaintDetail; created: boolean }> {
    const category = await this.repo.findCategory(input.categoryId);
    if (!category || !category.active) throw new ApiError('COMPLAINT_CATEGORY_INVALID', HttpStatus.BAD_REQUEST);
    if (!category.acceptsSubmissions) {
      throw new ApiError('COMPLAINT_CATEGORY_REDIRECTED', HttpStatus.UNPROCESSABLE_ENTITY, {
        agency: category.redirectAgency,
        phone: category.redirectPhone,
        note: category.redirectNote,
      });
    }
    if ((input.lat === undefined) !== (input.lng === undefined)) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['lat and lng must be sent together'] });
    }
    if (input.neighborhoodId && !(await this.repo.neighborhoodExists(input.neighborhoodId))) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['neighborhoodId'] });
    }

    const mobile = input.contactPhone ? normalizeTrMobile(input.contactPhone) : null;
    const linkedUserId = mobile ? await this.repo.findActiveUserIdByPhone(mobile) : null;
    const phone = mobile ?? input.contactPhone?.replace(/[^\d+]/g, '') ?? null;
    const moderation = moderateText(input.title, input.description, input.addressText);
    const now = this.clock.now();

    const { complaint, created } = await this.repo.create(
      {
        userId: linkedUserId,
        kind: input.kind,
        channel: input.channel,
        enteredById: p.userId,
        contactName: linkedUserId ? null : input.contactName?.trim() || null,
        contactPhone: linkedUserId ? null : phone || null,
        categoryId: category.id,
        title: input.title.trim(),
        description: input.description.trim(),
        unitId: category.defaultUnitId,
        neighborhoodId: input.neighborhoodId ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        addressText: input.addressText?.trim() || null,
        slaDueAt: new Date(now.getTime() + category.slaHours * HOUR_MS),
        idempotencyKey,
        moderationStatus: moderation.flagged ? 'FLAGGED' : 'CLEAN',
        moderationReasons: moderation.reasons,
      },
      Number(istanbulDate(now).slice(0, 4)),
      {
        actorId: p.userId,
        type: 'CREATED',
        payload: { author: 'MUNICIPALITY', to: 'RECEIVED', channel: input.channel },
        visibleToCitizen: true,
      },
    );
    return { detail: await this.build(complaint), created };
  }

  /** Route to another unit and/or a staff member of the unit. */
  async assign(p: Principal, id: string, body: { unitId?: string; assigneeId?: string | null }): Promise<StaffComplaintDetail> {
    const c = await this.load(p, id);
    this.assertWorkable(c);
    const targetUnit = body.unitId ?? c.unitId;
    if (!targetUnit) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['unitId'] });

    const movesUnit = targetUnit !== c.unitId;
    if (movesUnit) {
      if (!isManager(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
      if (!(await this.repo.unitExists(targetUnit))) {
        throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['unitId'] });
      }
    }
    const assigneeId = body.assigneeId === undefined ? (movesUnit ? null : c.assigneeId) : body.assigneeId;
    if (assigneeId && !(await this.repo.isStaffOfUnit(assigneeId, targetUnit))) {
      throw new ApiError('COMPLAINT_ASSIGNEE_INVALID', HttpStatus.BAD_REQUEST);
    }

    const toStatus: ComplaintStatus = ['RECEIVED', 'TRIAGED', 'REOPENED'].includes(c.status) ? 'ASSIGNED' : c.status;
    const events: NewComplaintEvent[] = [
      {
        actorId: p.userId,
        type: 'ASSIGNED',
        payload: { fromUnitId: c.unitId, toUnitId: targetUnit, assigneeId },
        visibleToCitizen: false,
      },
    ];
    if (movesUnit || toStatus !== c.status) {
      events.push({
        actorId: p.userId,
        type: 'STATUS_CHANGED',
        payload: { author: 'MUNICIPALITY', from: c.status, to: toStatus },
        visibleToCitizen: true,
      });
    }
    const updated = await this.cas(c, { unitId: targetUnit, assigneeId, status: toStatus }, events);
    if (toStatus !== c.status) await this.notifier.notifyCitizen(updated, { kind: 'STATUS_CHANGED', to: toStatus });
    return this.build(updated);
  }

  async changeStatus(p: Principal, id: string, to: ComplaintStatus, message?: string): Promise<StaffComplaintDetail> {
    const c = await this.load(p, id);
    this.assertWorkable(c);
    if (!canStaffTransition(c.status, to)) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    const text = message?.trim();
    // The citizen must always learn why it was resolved or rejected (transparency, §6.4).
    if ((to === 'RESOLVED' || to === 'REJECTED') && !text) {
      throw new ApiError('COMPLAINT_MESSAGE_REQUIRED', HttpStatus.BAD_REQUEST);
    }
    const now = this.clock.now();
    const patch: ComplaintPatch = { status: to };
    if (to === 'RESOLVED') patch.resolvedAt = now;
    if (to === 'CLOSED' || to === 'REJECTED') patch.closedAt = now;
    if (c.status === 'RESOLVED' && to === 'IN_PROGRESS') patch.resolvedAt = null;

    const updated = await this.cas(c, patch, [
      {
        actorId: p.userId,
        type: 'STATUS_CHANGED',
        payload: { author: 'MUNICIPALITY', from: c.status, to, ...(text ? { text } : {}) },
        visibleToCitizen: true,
      },
    ]);
    await this.notifier.notifyCitizen(updated, { kind: 'STATUS_CHANGED', to });
    return this.build(updated);
  }

  /** Answer visible to the citizen, signed as "Belediye" (never the staff member's name). */
  async reply(p: Principal, id: string, text: string): Promise<StaffComplaintDetail> {
    const c = await this.load(p, id);
    if (c.status === 'CLOSED' && c.duplicateOfId) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    await this.repo.addEvent(c.id, {
      actorId: p.userId,
      type: 'COMMENT',
      payload: { author: 'MUNICIPALITY', text: text.trim() },
      visibleToCitizen: true,
    });
    await this.notifier.notifyCitizen(c, { kind: 'REPLY' });
    return this.build(c);
  }

  /** Before / after photos of the fix; shown to the citizen (transparency, CLAUDE.md §6.4). */
  async addPhotos(
    p: Principal,
    id: string,
    kind: 'BEFORE' | 'AFTER',
    files: UploadedFile[] | undefined,
  ): Promise<StaffComplaintDetail> {
    const c = await this.load(p, id);
    this.assertWorkable(c);
    if (!this.media) throw new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE);
    const images = this.media.prepare(files);
    if (images.length === 0) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['photos'] });
    await this.media.attach(c.id, images, kind, p.userId, 'MUNICIPALITY');
    return this.build(c);
  }

  /** Internal note: never visible to the citizen. */
  async note(p: Principal, id: string, text: string): Promise<StaffComplaintDetail> {
    const c = await this.load(p, id);
    await this.repo.addEvent(c.id, {
      actorId: p.userId,
      type: 'COMMENT',
      payload: { internal: true, text: text.trim() },
      visibleToCitizen: false,
    });
    return this.build(c);
  }

  async setPriority(p: Principal, id: string, priority: ComplaintPriority): Promise<StaffComplaintDetail> {
    if (!isManager(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    const c = await this.load(p, id);
    if (c.priority === priority) return this.build(c);
    const updated = await this.cas(c, { priority }, [
      {
        actorId: p.userId,
        type: 'PRIORITY_CHANGED',
        payload: { fromPriority: c.priority, toPriority: priority },
        visibleToCitizen: false,
      },
    ]);
    return this.build(updated);
  }

  /** Moderation queue decision on a FLAGGED complaint. */
  async moderate(p: Principal, id: string, decision: 'APPROVE' | 'HIDE', message?: string): Promise<StaffComplaintDetail> {
    if (!isManager(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    const c = await this.load(p, id);
    if (c.moderationStatus !== 'FLAGGED') throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);

    const events: NewComplaintEvent[] = [
      { actorId: p.userId, type: 'MODERATED', payload: { decision }, visibleToCitizen: false },
    ];
    if (decision === 'APPROVE') return this.build(await this.cas(c, { moderationStatus: 'APPROVED' }, events));
    const now = this.clock.now();
    const close = isOpen(c.status);
    if (close) {
      events.push({
        actorId: p.userId,
        type: 'STATUS_CHANGED',
        payload: {
          author: 'MUNICIPALITY',
          from: c.status,
          to: 'REJECTED',
          text: message?.trim() || COMPLAINT_TEXTS_TR.hiddenByModeration,
        },
        visibleToCitizen: true,
      });
    }
    const updated = await this.cas(
      c,
      { moderationStatus: 'HIDDEN', ...(close ? { status: 'REJECTED' as const, closedAt: now } : {}) },
      events,
    );
    if (close) await this.notifier.notifyCitizen(updated, { kind: 'STATUS_CHANGED', to: 'REJECTED' });
    return this.build(updated);
  }

  /**
   * Duplicate handling (CLAUDE.md §6.4): closes `id` as a duplicate of `intoId`; its owner is
   * counted as a supporter of the remaining complaint so the signal is not lost.
   */
  async merge(p: Principal, id: string, intoId: string): Promise<StaffComplaintDetail> {
    if (!isManager(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    if (id === intoId) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['intoId'] });
    const source = await this.load(p, id);
    const target = await this.load(p, intoId);
    if (!isOpen(source.status) || !isOpen(target.status) || target.duplicateOfId !== null) {
      throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    }
    const now = this.clock.now();
    const updated = await this.cas(source, { status: 'CLOSED', closedAt: now, duplicateOfId: target.id }, [
      {
        actorId: p.userId,
        type: 'MERGED',
        payload: { author: 'MUNICIPALITY', from: source.status, to: 'CLOSED', text: COMPLAINT_TEXTS_TR.merged(target.trackingNo) },
        visibleToCitizen: true,
      },
    ]);
    await this.repo.addEvent(target.id, {
      actorId: p.userId,
      type: 'MERGED',
      payload: { mergedFrom: source.id, mergedTrackingNo: source.trackingNo },
      visibleToCitizen: false,
    });
    if (source.userId && source.userId !== target.userId) await this.repo.addSupport(target.id, source.userId);
    await this.notifier.notifyCitizen(updated, { kind: 'MERGED' });
    return this.build(updated);
  }

  /**
   * Loads a complaint the caller may see. Everything else is NOT_FOUND (no probing of ids):
   * other units' complaints, unassigned ones for unit staff, flagged/hidden ones for non-moderators.
   */
  private async load(p: Principal, id: string): Promise<ComplaintRecord> {
    const c = await this.repo.findById(id);
    if (!c) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (c.unitId) assertUnitAccess(p, c.unitId);
    else if (!hasAllUnitsAccess(p)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if ((c.moderationStatus === 'FLAGGED' || c.moderationStatus === 'HIDDEN') && !isManager(p)) {
      throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    }
    return c;
  }

  /** Flagged complaints must be approved before anyone works on them. */
  private assertWorkable(c: ComplaintRecord): void {
    if (c.moderationStatus === 'FLAGGED' || c.moderationStatus === 'HIDDEN') {
      throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    }
  }

  private async cas(c: ComplaintRecord, patch: ComplaintPatch, events: NewComplaintEvent[]): Promise<ComplaintRecord> {
    const updated = await this.repo.updateIfStatus(c.id, c.status, patch, events);
    if (!updated) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    return updated;
  }
}
