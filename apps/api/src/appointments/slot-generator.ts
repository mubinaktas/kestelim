import { dateRange, LocalDate, localInstant, weekdayOf } from './local-time';

export interface TemplateInput {
  weekday: number;
  startMinute: number;
  endMinute: number;
  slotMinutes: number;
  capacity: number;
  activeFrom: LocalDate;
  activeTo: LocalDate | null;
}

export interface ClosedPeriod {
  startsAt: Date;
  endsAt: Date;
}

export interface GeneratedSlot {
  startsAt: Date;
  endsAt: Date;
  capacity: number;
}

/**
 * Expands weekly templates into concrete slots for [from, to] (local dates, inclusive).
 * A slot that would run past the template's end is not created; slots overlapping a closed
 * period are skipped; overlapping templates are de-duplicated by start time (first wins).
 */
export function generateSlots(templates: TemplateInput[], closed: ClosedPeriod[], from: LocalDate, to: LocalDate): GeneratedSlot[] {
  const byStart = new Map<number, GeneratedSlot>();
  for (const date of dateRange(from, to)) {
    const weekday = weekdayOf(date);
    for (const t of templates) {
      if (t.weekday !== weekday || date < t.activeFrom || (t.activeTo !== null && date > t.activeTo)) continue;
      for (let m = t.startMinute; m + t.slotMinutes <= t.endMinute; m += t.slotMinutes) {
        const startsAt = localInstant(date, m);
        const endsAt = localInstant(date, m + t.slotMinutes);
        if (closed.some((c) => startsAt < c.endsAt && endsAt > c.startsAt)) continue;
        if (!byStart.has(startsAt.getTime())) byStart.set(startsAt.getTime(), { startsAt, endsAt, capacity: t.capacity });
      }
    }
  }
  return [...byStart.values()].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
