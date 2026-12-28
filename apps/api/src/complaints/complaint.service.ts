import { HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { hasCitizenUpdate } from './complaint.views';
import { createHash } from 'node:crypto';
import { assertOwner, Principal } from '../authz';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { normalizeTrMobile } from '../common/phone';
import { RateLimiter } from '../rate-limit/rate-limiter';
import { COMPLAINT_RULES, ComplaintRules } from './complaint.config';
import { ComplaintRepository } from './complaint.repositories';
import type {
  ComplaintCategoryRecord,
  ComplaintEventRecord,
  ComplaintKind,
  ComplaintRecord,
  NewComplaintEvent,
} from './complaint.types';
import { OPEN_STATUSES } from './complaint-status';
import { distanceMeters } from './geo';
import { ComplaintMediaService, MediaView, UploadedFile } from './media/complaint-media.service';
import { moderateText, ModerationResult } from './moderation/text-moderator';
import { isTrackingNo } from './tracking-no';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export interface CreateComplaintInput {
  kind: ComplaintKind;
  categoryId: string;
  title: string;
  description: string;
  neighborhoodId?: string;
  lat?: number;
  lng?: number;
  addressText?: string;
}

/** What the form of the app holds when nobody is signed in (K-279); topic and neighbourhood by name, as the citizen reads them. */
export interface GuestComplaintInput {
  topic: string;
  neighborhood?: string;
  addressText?: string;
  text: string;
  name: string;
  phone?: string;
  lat?: number;
  lng?: number;
}

/** Where a report goes whose topic has no category of its own. */
export const OTHER_TOPIC_SLUG = 'diger';
const SUGGESTIONS = new Set(['Öneri', 'Teşekkür']);
const GUEST_PER_PHONE = { scope: 'guest-report-phone', limit: 10, windowMs: DAY_MS };

/** The panel lists reports by title: the first words of what was written. */
export function guestTitle(topic: string, text: string): string {
  const line = text.trim().split(/\n|(?<=[.!?])\s/)[0].trim();
  const words = line.length <= 80 ? line : `${line.slice(0, 80).replace(/\s+\S*$/, '')}…`;
  return words.length >= 5 ? words : topic;
}

/** An open complaint near the citizen's pin; deliberately without title, text or owner. */
export interface SimilarComplaint {
  id: string;
  categoryName: string;
  status: ComplaintRecord['status'];
  /** Rounded to 10 m. */
  distanceMeters: number;
  supportCount: number;
  createdAt: Date;
  supportedByMe: boolean;
}

export interface CitizenComplaintDetail {
  complaint: ComplaintRecord;
  events: ComplaintEventRecord[];
  media: MediaView[];
  actions: CitizenActions;
}

/** What the citizen may do right now; the app shows only these buttons. */
export interface CitizenActions {
  canComment: boolean;
  canRate: boolean;
  canReopen: boolean;
}

const guestKeyHash = (key: string) => createHash('sha256').update(key).digest('hex');

@Injectable()
export class ComplaintService {
  private readonly logger = new Logger(ComplaintService.name);

  constructor(
    private readonly repo: ComplaintRepository,
    private readonly clock: Clock,
    @Inject(COMPLAINT_RULES) private readonly rules: ComplaintRules,
    @Optional() private readonly media?: ComplaintMediaService,
    @Optional() private readonly limiter?: RateLimiter,
  ) {}

  listCategories(): Promise<ComplaintCategoryRecord[]> {
    return this.repo.listCategories();
  }

  /**
   * Photos are validated and stripped of metadata before anything is written, so a bad file never
   * leaves a half-created complaint. If storing them fails after the complaint was saved, the
   * complaint stands and `photoUploadFailed` tells the app to retry via POST /complaints/{id}/photos.
   */
  async create(
    p: Principal,
    input: CreateComplaintInput,
    idempotencyKey: string,
    files?: UploadedFile[],
  ): Promise<{ complaint: ComplaintRecord; created: boolean; photoUploadFailed: boolean }> {
    const images = files?.length ? this.requireMedia().prepare(files) : [];
    const result = await this.createRecord(p, input, idempotencyKey);
    let photoUploadFailed = false;
    if (result.created && images.length > 0) {
      try {
        await this.requireMedia().attach(result.complaint.id, images, 'CITIZEN', p.userId, 'CITIZEN');
      } catch (err) {
        photoUploadFailed = true;
        this.logger.warn(
          `photo upload failed for complaint=${result.complaint.trackingNo}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    return { ...result, photoUploadFailed };
  }

  /**
   * A report sent from the app without an account (K-279). It lands in the same inbox; the telephone is what the sender typed,
   * so it is never linked to the account of that number. The key made by the app is the retry key and, later, the only way to
   * read the status: whoever knows the tracking number alone sees nothing.
   */
  async createGuest(input: GuestComplaintInput, key: string, files?: UploadedFile[]): Promise<{ detail: CitizenComplaintDetail; created: boolean; photoUploadFailed: boolean }> {
    const guestKey = guestKeyHash(key);
    const before = await this.repo.findByGuestKey(guestKey);
    if (before) return { detail: await this.detail(before), created: false, photoUploadFailed: false };

    const phone = input.phone ? (normalizeTrMobile(input.phone) ?? input.phone.replace(/[^\d+]/g, '')) : null;
    if (phone !== null && phone.replace(/\D/g, '').length < 10) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['phone'] });
    if ((input.lat === undefined) !== (input.lng === undefined)) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['lat and lng must be sent together'] });
    const media = files?.length ? this.requireMedia().prepareWithVideo(files) : [];
    const topic = input.topic.trim();
    const open = (await this.repo.listCategories()).filter((c) => c.acceptsSubmissions);
    const category = open.find((c) => c.name.toLocaleLowerCase('tr') === topic.toLocaleLowerCase('tr')) ?? open.find((c) => c.slug === OTHER_TOPIC_SLUG);
    if (!category) throw new ApiError('COMPLAINT_CATEGORY_INVALID', HttpStatus.BAD_REQUEST);
    if (phone) {
      const hit = await this.limiter?.hit(GUEST_PER_PHONE.scope, phone, GUEST_PER_PHONE.limit, GUEST_PER_PHONE.windowMs);
      if (hit && !hit.allowed) throw new ApiError('COMPLAINT_RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    }

    const hood = input.neighborhood?.trim() || null;
    const neighborhoodId = hood ? await this.repo.findNeighborhoodByName(hood) : null;
    const address = [neighborhoodId ? null : hood, input.addressText?.trim()].filter(Boolean).join(', ') || null;
    const title = guestTitle(topic, input.text);
    const moderation = moderateText(title, input.text, input.addressText);
    const now = this.clock.now();
    const { complaint, created } = await this.repo.create(
      {
        userId: null,
        kind: SUGGESTIONS.has(topic) ? 'SUGGESTION' : 'COMPLAINT',
        channel: 'APP',
        contactName: input.name.trim(),
        contactPhone: phone,
        categoryId: category.id,
        title,
        description: input.text.trim(),
        unitId: category.defaultUnitId,
        neighborhoodId,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        addressText: address,
        slaDueAt: new Date(now.getTime() + category.slaHours * HOUR_MS),
        idempotencyKey: guestKey,
        guestKey,
        moderationStatus: moderation.flagged ? 'FLAGGED' : 'CLEAN',
        moderationReasons: moderation.reasons,
      },
      Number(istanbulDate(now).slice(0, 4)),
      { actorId: null, type: 'CREATED', payload: { author: 'CITIZEN', to: 'RECEIVED' }, visibleToCitizen: true },
    );
    let photoUploadFailed = false;
    if (created && media.length) {
      try {
        await this.requireMedia().attach(complaint.id, media, 'CITIZEN', null, 'CITIZEN');
      } catch (err) {
        photoUploadFailed = true;
        this.logger.warn(`media upload failed for complaint=${complaint.trackingNo}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return { detail: await this.detail(complaint), created, photoUploadFailed };
  }

  /** What became of a report sent without an account. */
  async detailForGuest(key: string): Promise<CitizenComplaintDetail> {
    const complaint = await this.repo.findByGuestKey(guestKeyHash(key));
    if (!complaint) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const detail = await this.detail(complaint);
    // Answering, rating and reopening need an account.
    return { ...detail, actions: { canComment: false, canRate: false, canReopen: false } };
  }

  /** Add photos later (offline queue retry, or "Ek bilgi ekle"). */
  async addPhotos(p: Principal, id: string, files: UploadedFile[] | undefined): Promise<CitizenComplaintDetail> {
    const complaint = await this.owned(p, id);
    if (!this.actions(complaint).canComment) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    const images = this.requireMedia().prepare(files);
    if (images.length === 0) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['photos'] });
    await this.requireMedia().attach(complaint.id, images, 'CITIZEN', p.userId, 'CITIZEN');
    return this.detail(complaint);
  }

  private requireMedia(): ComplaintMediaService {
    if (!this.media) throw new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE);
    return this.media;
  }

  private async createRecord(
    p: Principal,
    input: CreateComplaintInput,
    idempotencyKey: string,
  ): Promise<{ complaint: ComplaintRecord; created: boolean }> {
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

    const moderation = moderateText(input.title, input.description, input.addressText);
    const now = this.clock.now();
    const recent = await this.repo.countCreatedByUserSince(p.userId, new Date(now.getTime() - DAY_MS));
    if (recent >= this.rules.maxPerUserPerDay) {
      throw new ApiError('COMPLAINT_RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    }

    return this.repo.create(
      {
        userId: p.userId,
        kind: input.kind,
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
      { actorId: p.userId, type: 'CREATED', payload: { author: 'CITIZEN', to: 'RECEIVED' }, visibleToCitizen: true },
    );
  }

  /** Lets the app warn politely before sending (insults, phone numbers, TC kimlik …). */
  precheck(title: string, description: string): ModerationResult {
    return moderateText(title, description);
  }

  /**
   * Open complaints of the same category near the pin from the last 14 days, so the citizen can
   * say "Ben de yaşıyorum" instead of filing a duplicate (CLAUDE.md §6.4). Own complaints excluded.
   */
  async similar(p: Principal, categoryId: string, lat: number, lng: number): Promise<SimilarComplaint[]> {
    const r = this.rules.similarRadiusMeters;
    const dLat = r / 111_320;
    const dLng = r / (111_320 * Math.cos((lat * Math.PI) / 180));
    const nearby = await this.repo.findNearby({
      categoryId,
      minLat: lat - dLat,
      maxLat: lat + dLat,
      minLng: lng - dLng,
      maxLng: lng + dLng,
      createdSince: new Date(this.clock.now().getTime() - this.rules.similarWindowDays * DAY_MS),
      statuses: OPEN_STATUSES,
    });
    const result: SimilarComplaint[] = [];
    for (const c of nearby) {
      if (c.userId === p.userId) continue;
      const d = distanceMeters(lat, lng, c.lat, c.lng);
      if (d > r) continue;
      result.push({
        id: c.id,
        categoryName: c.categoryName,
        status: c.status,
        distanceMeters: Math.round(d / 10) * 10,
        supportCount: c.supportCount,
        createdAt: c.createdAt,
        supportedByMe: false,
      });
    }
    const top = result.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 10);
    const mine = await this.repo.supportedBy(
      p.userId,
      top.map((c) => c.id),
    );
    return top.map((c) => ({ ...c, supportedByMe: mine.has(c.id) }));
  }

  /** "Ben de yaşıyorum": +1 to an open complaint of someone else; raises priority at a threshold. */
  async support(p: Principal, id: string): Promise<{ supportCount: number; alreadySupported: boolean }> {
    const c = await this.repo.findById(id);
    if (!c || c.moderationStatus === 'HIDDEN' || c.duplicateOfId !== null) {
      throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    }
    if (c.userId === p.userId || !OPEN_STATUSES.includes(c.status)) {
      throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    }
    const count = await this.repo.addSupport(c.id, p.userId);
    if (count === null) return { supportCount: c.supportCount, alreadySupported: true };

    await this.repo.addEvent(c.id, {
      actorId: p.userId,
      type: 'SUPPORTED',
      payload: { supportCount: count },
      visibleToCitizen: false,
    });
    if (count >= this.rules.supportsForHighPriority && (c.priority === 'LOW' || c.priority === 'NORMAL')) {
      await this.raisePriority(c);
    }
    return { supportCount: count, alreadySupported: false };
  }

  private async raisePriority(c: ComplaintRecord): Promise<void> {
    // Re-read: the status may have moved on; a lost race simply skips the automatic bump.
    const fresh = await this.repo.findById(c.id);
    if (!fresh || (fresh.priority !== 'LOW' && fresh.priority !== 'NORMAL')) return;
    await this.repo.updateIfStatus(fresh.id, fresh.status, { priority: 'HIGH' }, [
      {
        actorId: null,
        type: 'PRIORITY_CHANGED',
        payload: { author: 'SYSTEM', fromPriority: fresh.priority, toPriority: 'HIGH', reason: 'SUPPORT_THRESHOLD' },
        visibleToCitizen: false,
      },
    ]);
  }

  listMine(p: Principal, page: number, pageSize: number): Promise<{ items: ComplaintRecord[]; total: number }> {
    return this.repo.listByUser(p.userId, { skip: (page - 1) * pageSize, take: pageSize });
  }

  async detailForCitizen(p: Principal, trackingNo: string): Promise<CitizenComplaintDetail> {
    if (!isTrackingNo(trackingNo)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const complaint = await this.repo.findByTrackingNo(trackingNo);
    assertOwner(p, complaint?.userId);
    if (hasCitizenUpdate(complaint!)) await this.repo.markCitizenSeen(complaint!.id, this.clock.now());
    return this.detail(complaint!);
  }

  /** "Ek bilgi ekle": a citizen note on their own complaint. */
  async addCitizenComment(p: Principal, id: string, text: string): Promise<CitizenComplaintDetail> {
    const complaint = await this.owned(p, id);
    if (!this.actions(complaint).canComment) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    const moderation = moderateText(text);
    await this.repo.addEvent(complaint.id, {
      actorId: p.userId,
      type: 'COMMENT',
      // `flagged` / `moderationReasons` are staff-only keys; the citizen view never shows them.
      payload: {
        author: 'CITIZEN',
        text: text.trim(),
        ...(moderation.flagged ? { flagged: true, moderationReasons: moderation.reasons } : {}),
      },
      visibleToCitizen: true,
    });
    return this.detail(complaint);
  }

  /** Satisfaction 1–5 on a resolved complaint; closes it. */
  async rate(p: Principal, id: string, score: number, note?: string): Promise<CitizenComplaintDetail> {
    const complaint = await this.owned(p, id);
    if (complaint.status !== 'RESOLVED') throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    const now = this.clock.now();
    const trimmed = note?.trim() || null;
    const updated = await this.repo.updateIfStatus(
      complaint.id,
      'RESOLVED',
      { status: 'CLOSED', closedAt: now, satisfactionScore: score, satisfactionNote: trimmed },
      [
        {
          actorId: p.userId,
          type: 'RATED',
          payload: { author: 'CITIZEN', score, ...(trimmed ? { text: trimmed } : {}), from: 'RESOLVED', to: 'CLOSED' },
          visibleToCitizen: true,
        },
      ],
    );
    if (!updated) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    return this.detail(updated);
  }

  /** "Çözülmedi, yeniden aç": back to the unit with a fresh SLA. */
  async reopen(p: Principal, id: string, reason: string): Promise<CitizenComplaintDetail> {
    const complaint = await this.owned(p, id);
    if (complaint.status !== 'RESOLVED') throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    if (complaint.reopenCount >= this.rules.maxReopens) {
      throw new ApiError('COMPLAINT_REOPEN_LIMIT', HttpStatus.CONFLICT);
    }
    const now = this.clock.now();
    if (!this.withinReopenWindow(complaint, now)) throw new ApiError('COMPLAINT_REOPEN_EXPIRED', HttpStatus.CONFLICT);

    const category = await this.repo.findCategory(complaint.categoryId);
    const slaHours = category?.slaHours ?? 72;
    const events: NewComplaintEvent[] = [
      {
        actorId: p.userId,
        type: 'REOPENED',
        payload: { author: 'CITIZEN', from: 'RESOLVED', to: 'REOPENED', text: reason.trim() },
        visibleToCitizen: true,
      },
    ];
    const updated = await this.repo.updateIfStatus(
      complaint.id,
      'RESOLVED',
      {
        status: 'REOPENED',
        reopenCount: complaint.reopenCount + 1,
        resolvedAt: null,
        escalationLevel: 0,
        slaDueAt: new Date(now.getTime() + slaHours * HOUR_MS),
      },
      events,
    );
    if (!updated) throw new ApiError('COMPLAINT_STATE_INVALID', HttpStatus.CONFLICT);
    return this.detail(updated);
  }

  private async owned(p: Principal, id: string): Promise<ComplaintRecord> {
    const complaint = await this.repo.findById(id);
    assertOwner(p, complaint?.userId);
    return complaint!;
  }

  private async detail(complaint: ComplaintRecord): Promise<CitizenComplaintDetail> {
    const [events, media] = await Promise.all([
      this.repo.listEvents(complaint.id, { citizenVisibleOnly: true }),
      this.media ? this.media.views(complaint.id) : Promise.resolve([]),
    ]);
    return { complaint, events, media, actions: this.actions(complaint) };
  }

  private withinReopenWindow(c: ComplaintRecord, now: Date): boolean {
    const since = c.resolvedAt ?? c.updatedAt;
    return now.getTime() - since.getTime() <= this.rules.reopenWindowDays * DAY_MS;
  }

  actions(c: ComplaintRecord): CitizenActions {
    const now = this.clock.now();
    return {
      canComment: c.status !== 'CLOSED' && c.status !== 'REJECTED',
      canRate: c.status === 'RESOLVED',
      canReopen:
        c.status === 'RESOLVED' && c.reopenCount < this.rules.maxReopens && this.withinReopenWindow(c, now),
    };
  }
}
