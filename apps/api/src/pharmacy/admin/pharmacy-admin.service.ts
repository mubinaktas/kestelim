import { HttpStatus, Injectable } from '@nestjs/common';
import type { AuditEntry } from '../../audit/audit.repository';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { istanbulDayBounds } from '../../common/istanbul-time';
import { redactValue } from '../../common/redact';
import { dutyDayOf, isValidWindow } from '../duty-window';
import {
  AdminPharmacyView,
  AdminShiftView,
  PharmacyAdminRepository,
  PharmacyInput,
} from './pharmacy-admin.repository';

export interface StaffActor {
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Manual shifts must fall in this range around today, to catch typos such as a wrong year. */
const SHIFT_PAST_DAYS = 31;
const SHIFT_FUTURE_DAYS = 366;

const notFound = () => new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);

/**
 * Panel-side corrections of duty-pharmacy data (CLAUDE.md §6.5): staff can add pharmacies the
 * source does not list, enter or correct shifts when the source is down or wrong, and hide a
 * pharmacy. Scraped data stays the source's: staff take a shift over by entering it by hand.
 */
@Injectable()
export class PharmacyAdminService {
  constructor(
    private readonly repo: PharmacyAdminRepository,
    private readonly clock: Clock,
  ) {}

  listPharmacies(search?: string): Promise<AdminPharmacyView[]> {
    const q = search?.trim();
    return this.repo.listPharmacies(q ? q : null);
  }

  createPharmacy(input: PharmacyInput, actor: StaffActor): Promise<AdminPharmacyView> {
    const clean = cleanPharmacy(input);
    return this.repo.createPharmacy(clean, this.clock.now(), (saved) =>
      entry(actor, 'PHARMACY_CREATED', 'pharmacy', saved.id, { after: clean }),
    );
  }

  async updatePharmacy(
    id: string,
    patch: Partial<PharmacyInput> & { active?: boolean },
    actor: StaffActor,
  ): Promise<AdminPharmacyView> {
    const before = await this.repo.findPharmacy(id);
    if (!before) throw notFound();
    const clean = cleanPharmacyPatch(patch);
    if (before.sourceManaged && Object.keys(clean).some((k) => k !== 'active')) {
      throw new ApiError('PHARMACY_SOURCE_MANAGED', HttpStatus.CONFLICT);
    }
    const changed = changedFields(before, clean);
    if (Object.keys(changed.after).length === 0) return before;
    return this.repo.updatePharmacy(id, clean, this.clock.now(), (saved) =>
      entry(actor, 'PHARMACY_UPDATED', 'pharmacy', saved.id, changed),
    );
  }

  async listShifts(date: string): Promise<AdminShiftView[]> {
    const bounds = istanbulDayBounds(date);
    if (!bounds) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['date'] });
    return this.repo.listShiftsStartingBetween(bounds.start, bounds.end);
  }

  async createShift(
    input: { pharmacyId: string; startsAt: Date; endsAt: Date },
    actor: StaffActor,
  ): Promise<AdminShiftView> {
    const now = this.clock.now();
    this.assertValidWindow(input, now);
    if (!(await this.repo.findPharmacy(input.pharmacyId))) throw notFound();

    const existing = await this.repo.findShiftByStart(input.pharmacyId, input.startsAt);
    if (existing?.source === 'MANUAL') throw new ApiError('SHIFT_CONFLICT', HttpStatus.CONFLICT);

    const shift = { ...input, date: dutyDayOf(input) };
    return this.repo.saveManualShift(shift, now, (saved) =>
      entry(actor, 'DUTY_SHIFT_SAVED', 'pharmacy_duty_day', saved.id, {
        after: windowOf(saved),
        pharmacyId: input.pharmacyId,
        // A scraped shift taken over by hand: keep what the source said.
        ...(existing ? { tookOverFromSource: windowOf(existing) } : {}),
      }),
    );
  }

  async updateShift(id: string, patch: { startsAt?: Date; endsAt?: Date }, actor: StaffActor): Promise<AdminShiftView> {
    const before = await this.repo.findShift(id);
    if (!before) throw notFound();
    if (before.source !== 'MANUAL') throw new ApiError('SHIFT_NOT_MANUAL', HttpStatus.CONFLICT);

    const now = this.clock.now();
    const window = { startsAt: patch.startsAt ?? before.startsAt, endsAt: patch.endsAt ?? before.endsAt };
    this.assertValidWindow(window, now);
    if (window.startsAt.getTime() !== before.startsAt.getTime()) {
      const clash = await this.repo.findShiftByStart(before.pharmacy.id, window.startsAt);
      if (clash && clash.id !== id) throw new ApiError('SHIFT_CONFLICT', HttpStatus.CONFLICT);
    }
    return this.repo.updateShift(id, { ...window, date: dutyDayOf(window) }, now, (saved) =>
      entry(actor, 'DUTY_SHIFT_UPDATED', 'pharmacy_duty_day', saved.id, {
        before: windowOf(before),
        after: windowOf(saved),
        pharmacyId: before.pharmacy.id,
      }),
    );
  }

  async deleteShift(id: string, actor: StaffActor): Promise<void> {
    const before = await this.repo.findShift(id);
    if (!before) throw notFound();
    if (before.source !== 'MANUAL') throw new ApiError('SHIFT_NOT_MANUAL', HttpStatus.CONFLICT);
    await this.repo.deleteShift(
      id,
      this.clock.now(),
      entry(actor, 'DUTY_SHIFT_DELETED', 'pharmacy_duty_day', id, { before: windowOf(before), pharmacyId: before.pharmacy.id }),
    );
  }

  private assertValidWindow(w: { startsAt: Date; endsAt: Date }, now: Date): void {
    const start = w.startsAt.getTime();
    if (
      !isValidWindow(w) ||
      start < now.getTime() - SHIFT_PAST_DAYS * DAY_MS ||
      start > now.getTime() + SHIFT_FUTURE_DAYS * DAY_MS
    ) {
      throw new ApiError('SHIFT_INVALID', HttpStatus.BAD_REQUEST);
    }
  }
}

function entry(
  actor: StaffActor,
  action: string,
  entity: string,
  entityId: string,
  diff: Record<string, unknown>,
): AuditEntry {
  // Same treatment as AuditService.record: phone numbers masked, user agent capped.
  return {
    actorId: actor.actorId,
    action,
    entity,
    entityId,
    diff: redactValue(diff),
    ip: actor.ip,
    userAgent: actor.userAgent ? actor.userAgent.slice(0, 512) : null,
  };
}

function windowOf(s: { startsAt: Date; endsAt: Date }) {
  return { startsAt: s.startsAt.toISOString(), endsAt: s.endsAt.toISOString() };
}

function cleanPhones(phones: string[]): string[] {
  return [...new Set(phones.map((p) => p.trim().replace(/\s+/g, ' ')).filter(Boolean))];
}

function cleanPharmacy(input: PharmacyInput): PharmacyInput {
  return {
    name: input.name.trim(),
    address: input.address.trim(),
    addressNote: input.addressNote?.trim() ? input.addressNote.trim() : null,
    phones: cleanPhones(input.phones),
    lat: input.lat ?? null,
    lng: input.lng ?? null,
  };
}

function cleanPharmacyPatch(patch: Partial<PharmacyInput> & { active?: boolean }) {
  const out: Partial<PharmacyInput> & { active?: boolean } = {};
  if (patch.name !== undefined) out.name = patch.name.trim();
  if (patch.address !== undefined) out.address = patch.address.trim();
  if (patch.addressNote !== undefined) out.addressNote = patch.addressNote?.trim() ? patch.addressNote.trim() : null;
  if (patch.phones !== undefined) out.phones = cleanPhones(patch.phones);
  if (patch.lat !== undefined) out.lat = patch.lat;
  if (patch.lng !== undefined) out.lng = patch.lng;
  if (patch.active !== undefined) out.active = patch.active;
  return out;
}

function changedFields(before: AdminPharmacyView, patch: Record<string, unknown>) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    const old = (before as unknown as Record<string, unknown>)[key];
    if (JSON.stringify(old) !== JSON.stringify(value)) {
      b[key] = old;
      a[key] = value;
    }
  }
  return { before: b, after: a };
}
