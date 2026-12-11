/**
 * Front-desk helpers for the daily appointment list (K-031, K-032, K-074).
 * QR content is `KESTELIM:APPT:1:<appointmentId>:<code>` (K-031); codes are 6 characters without 0/O, 1/I.
 */

/** Daily list row: `dayList()` in apps/api/src/appointments/admin/admin-appointments.service.ts. */
export type DeskAppointment = {
  id: string;
  status: 'BOOKED' | 'CANCELLED_BY_USER' | 'CANCELLED_BY_UNIT' | 'COMPLETED' | 'NO_SHOW';
  code: string;
  channel: string;
  startsAt: string;
  endsAt: string;
  service: { id: string; name: string };
  citizen: { fullName: string | null; phone: string };
  note: string | null;
  completedAt: string | null;
};

const QR_PREFIX = 'KESTELIM:APPT:';

export function normalizeCode(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

export type CheckInRequest = { qrPayload: string } | { appointmentId: string; code: string };

/**
 * What the desk typed or scanned (a USB/Bluetooth QR reader types like a keyboard) → check-in request.
 * A QR payload goes to the API as is; a bare code is matched against today's list first, so a typo is caught
 * before it counts as a failed attempt.
 */
export function checkInRequest(input: string, rows: readonly DeskAppointment[]): CheckInRequest | { error: 'EMPTY' | 'NO_MATCH' } {
  const v = input.trim();
  if (!v) return { error: 'EMPTY' };
  if (v.toUpperCase().startsWith(QR_PREFIX)) return { qrPayload: v };
  const code = normalizeCode(v);
  const hit = rows.find((r) => r.status === 'BOOKED' && r.code.toUpperCase() === code);
  return hit ? { appointmentId: hit.id, code } : { error: 'NO_MATCH' };
}

/** "Gelmedi" only after the start time (API: NO_SHOW_TOO_EARLY). */
export function canMarkNoShow(row: Pick<DeskAppointment, 'status' | 'startsAt'>, now: Date = new Date()): boolean {
  return row.status === 'BOOKED' && Date.parse(row.startsAt) <= now.getTime();
}

export function statusTone(status: DeskAppointment['status']): 'info' | 'success' | 'warning' | 'error' | 'neutral' {
  switch (status) {
    case 'BOOKED':
      return 'info';
    case 'COMPLETED':
      return 'success';
    case 'NO_SHOW':
      return 'warning';
    default:
      return 'neutral';
  }
}

/** Counts for the day's summary line. */
export function daySummary(rows: readonly DeskAppointment[]): Record<'total' | 'waiting' | 'done' | 'noShow' | 'cancelled', number> {
  const c = { total: rows.length, waiting: 0, done: 0, noShow: 0, cancelled: 0 };
  for (const r of rows) {
    if (r.status === 'BOOKED') c.waiting++;
    else if (r.status === 'COMPLETED') c.done++;
    else if (r.status === 'NO_SHOW') c.noShow++;
    else c.cancelled++;
  }
  return c;
}
