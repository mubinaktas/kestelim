/**
 * Library events with seats and a waiting list (apps/api library-events, K-037; panel K-144). Pure helpers: the
 * event's phase, the form checks (same limits as LibraryEventDto / library-events.service.ts create/update) and
 * the door check-in (QR `KESTELIM:LEV:1:<registrationId>:<code>`, or the 6-character code read out by the visitor).
 */
export type LibraryEvent = {
  id: string;
  unitId: string;
  title: string;
  description: string | null;
  place: string | null;
  audienceNote: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number;
  seatsLeft: number;
  waitlistCapacity: number;
  waitlistLength: number;
  maxSeatsPerRegistration: number;
  registrationOpensAt: string | null;
  registrationOpen: boolean;
  status?: 'ACTIVE' | 'CANCELLED';
  cancelReason?: string | null;
  notified?: number;
};

/** `GET /admin/library/events/{id}` (API K-117): the list view + status, timestamps and counts per registration status. */
export type LibraryEventDetailView = LibraryEvent & {
  status: 'ACTIVE' | 'CANCELLED';
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  registrationsByStatus: Partial<Record<RegistrationStatus, { registrations: number; seats: number }>>;
};

export type RegistrationStatus = 'REGISTERED' | 'WAITLISTED' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW' | 'EVENT_CANCELLED' | 'EXPIRED';
export type EventRegistration = {
  id: string;
  status: RegistrationStatus;
  seats: number;
  code: string;
  citizen: { fullName: string | null };
  createdAt: string;
  promotedAt: string | null;
  checkedInAt: string | null;
};

export type EventPhase = 'CANCELLED' | 'ENDED' | 'ONGOING' | 'OPEN' | 'NOT_YET_OPEN' | 'FULL';

export function eventPhase(e: Pick<LibraryEvent, 'status' | 'startsAt' | 'endsAt' | 'registrationOpensAt' | 'seatsLeft' | 'waitlistCapacity' | 'waitlistLength'>, now: number = Date.now()): EventPhase {
  if (e.status === 'CANCELLED') return 'CANCELLED';
  if (Date.parse(e.endsAt) <= now) return 'ENDED';
  if (Date.parse(e.startsAt) <= now) return 'ONGOING';
  if (e.registrationOpensAt && Date.parse(e.registrationOpensAt) > now) return 'NOT_YET_OPEN';
  if (e.seatsLeft <= 0 && e.waitlistLength >= e.waitlistCapacity) return 'FULL';
  return 'OPEN';
}

/** Editing and cancelling are refused by the API once the event is cancelled or over (`LIBRARY_EVENT_CLOSED`). */
export const isChangeable = (phase: EventPhase): boolean => phase !== 'CANCELLED' && phase !== 'ENDED';

/** Seats already given (registered + attended): the capacity can never go below this. */
export const seatsTaken = (e: Pick<LibraryEvent, 'capacity' | 'seatsLeft'>): number => Math.max(0, e.capacity - e.seatsLeft);

export type EventProblem = 'TITLE' | 'START' | 'START_PAST' | 'END_ORDER' | 'TOO_LONG' | 'CAPACITY' | 'WAITLIST' | 'MAX_SEATS' | 'OPENS_ORDER' | 'CAPACITY_BELOW_TAKEN';

const intIn = (v: string, min: number, max: number) => /^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max;

export function checkNewEvent(d: { title: string; startsAt: string | null; endsAt: string | null; capacity: string; waitlistCapacity: string; maxSeats: string; opensAt: string | null }, now: number = Date.now()): EventProblem | null {
  const title = d.title.trim();
  if (title.length < 3 || title.length > 120) return 'TITLE';
  if (!d.startsAt || !d.endsAt) return 'START';
  const s = Date.parse(d.startsAt);
  const e = Date.parse(d.endsAt);
  if (s <= now) return 'START_PAST';
  if (e <= s) return 'END_ORDER';
  if (e - s > 12 * 3600 * 1000) return 'TOO_LONG';
  if (!intIn(d.capacity, 1, 2000)) return 'CAPACITY';
  if (d.waitlistCapacity.trim() && !intIn(d.waitlistCapacity, 0, 500)) return 'WAITLIST';
  if (d.maxSeats.trim() && !intIn(d.maxSeats, 1, 6)) return 'MAX_SEATS';
  if (d.opensAt && Date.parse(d.opensAt) >= s) return 'OPENS_ORDER';
  return null;
}

export function checkEventEdit(d: { title: string; capacity: string; waitlistCapacity: string }, taken: number): EventProblem | null {
  const title = d.title.trim();
  if (title.length < 3 || title.length > 120) return 'TITLE';
  if (!intIn(d.capacity, 1, 2000)) return 'CAPACITY';
  if (Number(d.capacity) < taken) return 'CAPACITY_BELOW_TAKEN';
  if (!intIn(d.waitlistCapacity, 0, 500)) return 'WAITLIST';
  return null;
}

const PREFIX = 'KESTELIM:LEV:';

/** Scanned QR is passed as is; a read-out code is matched to a registered ticket of this event. */
export function eventCheckIn(input: string, regs: readonly EventRegistration[]): { qrPayload: string } | { error: 'EMPTY' | 'NO_MATCH' | 'WRONG_QR' | 'ALREADY_IN' } {
  const v = input.trim();
  if (!v) return { error: 'EMPTY' };
  if (v.toUpperCase().startsWith(PREFIX)) return { qrPayload: v };
  if (v.toUpperCase().startsWith('KESTELIM:')) return { error: 'WRONG_QR' };
  const code = v.replace(/[\s-]/g, '').toUpperCase();
  const hit = regs.find((r) => r.code.toUpperCase() === code && (r.status === 'REGISTERED' || r.status === 'ATTENDED'));
  if (!hit) return { error: 'NO_MATCH' };
  if (hit.status === 'ATTENDED') return { error: 'ALREADY_IN' };
  return { qrPayload: `KESTELIM:LEV:1:${hit.id}:${hit.code}` };
}

/** Counts for the attendee list header (people and seats are different things: one registration may hold up to 6 seats). */
export function registrationSummary(regs: readonly EventRegistration[]) {
  const seats = (s: RegistrationStatus[]) => regs.filter((r) => s.includes(r.status)).reduce((n, r) => n + r.seats, 0);
  return {
    registeredSeats: seats(['REGISTERED', 'ATTENDED']),
    attendedSeats: seats(['ATTENDED']),
    waitingPeople: regs.filter((r) => r.status === 'WAITLISTED').length,
  };
}

/** Waiting list first-come order, then the rest by status. */
export function sortRegistrations(regs: readonly EventRegistration[]): EventRegistration[] {
  const order: Record<RegistrationStatus, number> = { REGISTERED: 0, ATTENDED: 1, WAITLISTED: 2, NO_SHOW: 3, CANCELLED: 4, EXPIRED: 5, EVENT_CANCELLED: 6 };
  return [...regs].sort((a, b) => order[a.status] - order[b.status] || Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

const COUNT_ORDER: RegistrationStatus[] = ['REGISTERED', 'ATTENDED', 'NO_SHOW', 'WAITLISTED', 'EXPIRED', 'CANCELLED', 'EVENT_CANCELLED'];

/**
 * Rows for the per-status count table (K-162), in a fixed reading order, only statuses that occur. For a past event
 * this is the report: how many came, how many did not. Unknown statuses from a newer API go last, not dropped.
 */
export function statusCounts(by: LibraryEventDetailView['registrationsByStatus']): Array<{ status: string; registrations: number; seats: number }> {
  const known = COUNT_ORDER.filter((s) => by[s]).map((s) => ({ status: s as string, ...by[s]! }));
  const rest = Object.entries(by as Record<string, { registrations: number; seats: number }>)
    .filter(([s]) => !COUNT_ORDER.includes(s as RegistrationStatus))
    .map(([status, v]) => ({ status, ...v }));
  return [...known, ...rest];
}

/** Share of seats that came among seats that were expected (ATTENDED / (ATTENDED + NO_SHOW)), 0–100; null before any outcome. */
export function attendanceRate(by: LibraryEventDetailView['registrationsByStatus']): number | null {
  const came = by.ATTENDED?.seats ?? 0;
  const missed = by.NO_SHOW?.seats ?? 0;
  return came + missed ? Math.round((came / (came + missed)) * 100) : null;
}
