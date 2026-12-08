import { HttpStatus, Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { assertOwner } from '../authz/unit-scope';
import type { Principal } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateAppointmentCode, qrPayload } from './appointment-code';
import { AppointmentRow, AppointmentStore, BookingFailure, BookingResult } from './appointment.store';
import { parseBookingRules } from './booking-rules';

export interface AppointmentView {
  id: string;
  status: string;
  code: string;
  qrPayload: string;
  startsAt: string;
  endsAt: string;
  service: { id: string; name: string; requiredDocuments: string[] };
  unit: { id: string; name: string; address: string | null; phone: string | null; lat: number | null; lng: number | null };
  note: string | null;
  channel: string;
  /** True while the user may still cancel / reschedule in the app. */
  changeable: boolean;
  changeableUntil: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,64}$/;

/** Citizen side of appointments (CLAUDE.md §6.3). */
@Injectable()
export class AppointmentsService {
  constructor(
    private readonly store: AppointmentStore,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async book(
    p: Principal,
    input: { slotId: string; note?: string; idempotencyKey: string | undefined },
  ): Promise<{ appointment: AppointmentView; replayed: boolean }> {
    const key = requireIdempotencyKey(input.idempotencyKey);
    const result = await this.store.book({
      userId: p.userId,
      slotId: input.slotId,
      idempotencyKey: key,
      code: generateAppointmentCode(),
      now: this.clock.now(),
      channel: 'APP',
      createdById: null,
      note: input.note?.trim() || null,
    });
    return this.handleResult(result);
  }

  async reschedule(
    p: Principal,
    appointmentId: string,
    input: { slotId: string; idempotencyKey: string | undefined },
  ): Promise<{ appointment: AppointmentView; replayed: boolean }> {
    const key = requireIdempotencyKey(input.idempotencyKey);
    const current = await this.mustOwn(p, appointmentId);
    // A retry of an already completed reschedule replays instead of failing on the old (now cancelled) one.
    if (current.status === 'BOOKED') this.assertChangeable(current);
    const result = await this.store.book({
      userId: p.userId,
      slotId: input.slotId,
      idempotencyKey: key,
      code: generateAppointmentCode(),
      now: this.clock.now(),
      channel: current.channel,
      createdById: null,
      note: current.note,
      replacesAppointmentId: current.status === 'BOOKED' ? current.id : undefined,
    });
    if (result.kind === 'created' && current.status !== 'BOOKED') throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.handleResult(result);
  }

  async cancel(p: Principal, appointmentId: string, reason: string | undefined, meta: RequestMeta): Promise<AppointmentView> {
    const current = await this.mustOwn(p, appointmentId);
    if (current.status !== 'BOOKED') throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    this.assertChangeable(current);
    const cancelled = await this.store.cancel(appointmentId, 'CANCELLED_BY_USER', reason?.trim() || null, this.clock.now());
    if (!cancelled) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    await this.audit.recordSafe({ actorId: p.userId, action: 'APPOINTMENT_CANCELLED_BY_USER', entity: 'appointment', entityId: appointmentId, ...meta });
    return this.view(cancelled);
  }

  async get(p: Principal, appointmentId: string): Promise<AppointmentView> {
    return this.view(await this.mustOwn(p, appointmentId));
  }

  async mine(p: Principal, filter: 'upcoming' | 'past'): Promise<AppointmentView[]> {
    return (await this.store.listForUser(p.userId, filter, this.clock.now())).map((a) => this.view(a));
  }

  async calendar(p: Principal, appointmentId: string): Promise<string> {
    return toIcs(this.view(await this.mustOwn(p, appointmentId)), this.clock.now());
  }

  view(a: AppointmentRow): AppointmentView {
    const rules = parseBookingRules(a.service.bookingRules);
    const until = new Date(a.slot.startsAt.getTime() - rules.cancelMinMinutes * 60_000);
    const changeable = a.status === 'BOOKED' && this.clock.now() < until;
    return {
      id: a.id,
      status: a.status,
      code: a.code,
      qrPayload: qrPayload(a.id, a.code),
      startsAt: a.slot.startsAt.toISOString(),
      endsAt: a.slot.endsAt.toISOString(),
      service: { id: a.service.id, name: a.service.name, requiredDocuments: a.service.requiredDocuments },
      unit: a.service.unit,
      note: a.note,
      channel: a.channel,
      changeable,
      changeableUntil: a.status === 'BOOKED' ? until.toISOString() : null,
      cancelledAt: a.cancelledAt?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
    };
  }

  handleResult(result: BookingResult): { appointment: AppointmentView; replayed: boolean } {
    if (result.kind === 'created' || result.kind === 'replayed') {
      return { appointment: this.view(result.appointment), replayed: result.kind === 'replayed' };
    }
    throw bookingError(result);
  }

  private async mustOwn(p: Principal, appointmentId: string): Promise<AppointmentRow> {
    const a = await this.store.findById(appointmentId);
    assertOwner(p, a?.userId);
    return a!;
  }

  private assertChangeable(a: AppointmentRow): void {
    const rules = parseBookingRules(a.service.bookingRules);
    if (this.clock.now().getTime() > a.slot.startsAt.getTime() - rules.cancelMinMinutes * 60_000) {
      throw new ApiError('CANCEL_TOO_LATE', HttpStatus.CONFLICT, { minutesBefore: rules.cancelMinMinutes });
    }
  }
}

export function bookingError(f: BookingFailure): ApiError {
  switch (f.kind) {
    case 'slot_full':
      return new ApiError('SLOT_FULL', HttpStatus.CONFLICT);
    case 'slot_unavailable':
      return new ApiError('SLOT_NOT_AVAILABLE', HttpStatus.CONFLICT);
    case 'key_reused':
      return new ApiError('IDEMPOTENCY_KEY_REUSED', HttpStatus.UNPROCESSABLE_ENTITY);
    case 'limit':
      return new ApiError('APPOINTMENT_LIMIT', HttpStatus.CONFLICT, { rule: f.rule });
    case 'no_show_block':
      return new ApiError('APPOINTMENT_BLOCKED', HttpStatus.FORBIDDEN, { until: f.until.toISOString() });
  }
}

function requireIdempotencyKey(key: string | undefined): string {
  if (!key || !IDEMPOTENCY_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
  return key;
}

/** RFC 5545 event for "Takvime ekle". Times in UTC; text escaped. */
export function toIcs(a: AppointmentView, now: Date): string {
  const fmt = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const docs = a.service.requiredDocuments.length ? `\\nGerekli belgeler: ${a.service.requiredDocuments.map(esc).join('\\, ')}` : '';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KESTELIM//Randevu//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${a.id}@kestelim`,
    `DTSTAMP:${fmt(now.toISOString())}`,
    `DTSTART:${fmt(a.startsAt)}`,
    `DTEND:${fmt(a.endsAt)}`,
    `SUMMARY:${esc(`${a.service.name} randevusu (${a.unit.name})`)}`,
    `DESCRIPTION:${esc(`Randevu kodu: ${a.code}`)}${docs}`,
    ...(a.unit.address ? [`LOCATION:${esc(a.unit.address)}`] : []),
    ...(a.unit.lat !== null && a.unit.lng !== null ? [`GEO:${a.unit.lat};${a.unit.lng}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(`${a.service.name} randevunuz 2 saat sonra`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
