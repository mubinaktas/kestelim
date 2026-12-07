import { istanbulDayBounds, istanbulToInstant } from '../common/istanbul-time';

/**
 * Pure semt pazarı rules (CLAUDE.md §6.6): which market is set up on an Istanbul calendar day,
 * where and when, after weekly rules and one-off exceptions (holiday, weather, road works).
 * No I/O — the query service feeds it repository data, tests feed it plain objects.
 */

export const MINUTES_PER_DAY = 24 * 60;

/** weekday: 0 = Monday … 6 = Sunday (market_schedule.weekday). Minutes after local midnight. */
export interface WeeklyRule {
  weekday: number;
  opensAtMinute: number;
  closesAtMinute: number;
  /** YYYY-MM-DD, inclusive */
  activeFrom: string;
  /** YYYY-MM-DD, inclusive; null = open-ended */
  activeTo: string | null;
}

export type ExceptionType = 'CANCELLED' | 'MOVED' | 'TIME_CHANGED';

export interface MarketException {
  date: string;
  type: ExceptionType;
  note: string;
  movedAddress: string | null;
  movedLat: number | null;
  movedLng: number | null;
  newOpensAtMinute: number | null;
  newClosesAtMinute: number | null;
}

export interface MarketInfo {
  id: string;
  name: string;
  neighborhoodName: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  description: string | null;
  transportInfo: string | null;
}

export interface MarketWithRules {
  market: MarketInfo;
  rules: WeeklyRule[];
  exceptions: MarketException[];
}

/** SCHEDULED = as usual; the rest come from an exception and must be shown as a prominent notice. */
export type OccurrenceStatus = 'SCHEDULED' | ExceptionType;

export interface MarketOccurrence {
  market: MarketInfo;
  date: string;
  status: OccurrenceStatus;
  /** null when cancelled */
  opensAt: Date | null;
  closesAt: Date | null;
  /** "08:00" in Istanbul time, for display; null when cancelled */
  opensAtLocal: string | null;
  closesAtLocal: string | null;
  /** Where it is set up that day (the moved location if MOVED). */
  address: string;
  lat: number | null;
  lng: number | null;
  /** Staff note explaining the exception, e.g. "Bayram nedeniyle kurulmayacak". */
  note: string | null;
}

/** ISO weekday index of a YYYY-MM-DD date: 0 = Monday … 6 = Sunday. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const sundayFirst = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (sundayFirst + 6) % 7;
}

/** YYYY-MM-DD plus n calendar days. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function isValidDate(date: string): boolean {
  return istanbulDayBounds(date) !== null;
}

export function formatMinute(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Instant of `minute` after Istanbul midnight on `date`; 1440 means the next midnight. */
export function instantAt(date: string, minute: number): Date {
  const bounds = istanbulDayBounds(date);
  if (!bounds) throw new Error(`invalid date ${date}`);
  if (minute >= MINUTES_PER_DAY) return bounds.end;
  const [year, month, day] = date.split('-').map(Number);
  const instant = istanbulToInstant({ year, month, day, hour: Math.floor(minute / 60), minute: minute % 60 });
  if (!instant) throw new Error(`no such Istanbul time ${date} ${formatMinute(minute)}`);
  return instant;
}

export function isValidTimeRange(opensAtMinute: number, closesAtMinute: number): boolean {
  return (
    Number.isInteger(opensAtMinute) &&
    Number.isInteger(closesAtMinute) &&
    opensAtMinute >= 0 &&
    closesAtMinute <= MINUTES_PER_DAY &&
    opensAtMinute < closesAtMinute
  );
}

/** The weekly rule in force for `date`; if seasonal rules overlap, the most recently started wins. */
export function ruleFor(rules: WeeklyRule[], date: string): WeeklyRule | null {
  const weekday = weekdayOf(date);
  const candidates = rules.filter(
    (r) => r.weekday === weekday && r.activeFrom <= date && (r.activeTo === null || date <= r.activeTo),
  );
  if (candidates.length === 0) return null;
  return candidates.reduce((best, r) => (r.activeFrom > best.activeFrom ? r : best));
}

/**
 * The market's occurrence on `date`, or null if it is not set up that day.
 * Exceptions only change an existing weekly occurrence; they never invent an extra market day.
 */
export function occurrenceOn(entry: MarketWithRules, date: string): MarketOccurrence | null {
  const rule = ruleFor(entry.rules, date);
  if (!rule) return null;

  const exception = entry.exceptions.find((e) => e.date === date) ?? null;
  const { market } = entry;
  let opens = rule.opensAtMinute;
  let closes = rule.closesAtMinute;
  let address = market.address;
  let lat = market.lat;
  let lng = market.lng;

  if (exception?.type === 'CANCELLED') {
    return {
      market,
      date,
      status: 'CANCELLED',
      opensAt: null,
      closesAt: null,
      opensAtLocal: null,
      closesAtLocal: null,
      address,
      lat,
      lng,
      note: exception.note,
    };
  }

  if (exception) {
    // A moved market may also change hours, and a time change may come with no new place.
    if (
      exception.newOpensAtMinute !== null &&
      exception.newClosesAtMinute !== null &&
      isValidTimeRange(exception.newOpensAtMinute, exception.newClosesAtMinute)
    ) {
      opens = exception.newOpensAtMinute;
      closes = exception.newClosesAtMinute;
    }
    if (exception.type === 'MOVED' && exception.movedAddress) {
      address = exception.movedAddress;
      lat = exception.movedLat;
      lng = exception.movedLng;
    }
  }

  return {
    market,
    date,
    status: exception ? exception.type : 'SCHEDULED',
    opensAt: instantAt(date, opens),
    closesAt: instantAt(date, closes),
    opensAtLocal: formatMinute(opens),
    closesAtLocal: closes >= MINUTES_PER_DAY ? '24:00' : formatMinute(closes),
    address,
    lat,
    lng,
    note: exception?.note ?? null,
  };
}

const collator = new Intl.Collator('tr', { sensitivity: 'base' });

/** All occurrences on `date`: notices (cancelled/moved/changed) first, then by opening time and name. */
export function occurrencesOn(entries: MarketWithRules[], date: string): MarketOccurrence[] {
  return entries
    .map((e) => occurrenceOn(e, date))
    .filter((o): o is MarketOccurrence => o !== null)
    .sort((a, b) => {
      const notice = Number(b.status !== 'SCHEDULED') - Number(a.status !== 'SCHEDULED');
      if (notice !== 0) return notice;
      const byTime = (a.opensAt?.getTime() ?? 0) - (b.opensAt?.getTime() ?? 0);
      return byTime !== 0 ? byTime : collator.compare(a.market.name, b.market.name);
    });
}

/** Half-open, like duty shifts: open from the first minute, closed at the closing minute. */
export function isOpenAt(o: MarketOccurrence, at: Date): boolean {
  if (!o.opensAt || !o.closesAt) return false;
  const t = at.getTime();
  return o.opensAt.getTime() <= t && t < o.closesAt.getTime();
}
