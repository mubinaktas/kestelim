import { generateSlots, TemplateInput } from './slot-generator';

const weekdayMorning = (weekday: number, extra: Partial<TemplateInput> = {}): TemplateInput => ({
  weekday,
  startMinute: 9 * 60,
  endMinute: 10 * 60,
  slotMinutes: 20,
  capacity: 2,
  activeFrom: '2026-01-01',
  activeTo: null,
  ...extra,
});

describe('generateSlots', () => {
  it('expands a weekly template into local-time slots for the right weekdays', () => {
    const slots = generateSlots([weekdayMorning(0)], [], '2026-12-07', '2026-12-14');
    expect(slots.map((s) => s.startsAt.toISOString())).toEqual([
      '2026-12-07T06:00:00.000Z',
      '2026-12-07T06:20:00.000Z',
      '2026-12-07T06:40:00.000Z',
      '2026-12-14T06:00:00.000Z',
      '2026-12-14T06:20:00.000Z',
      '2026-12-14T06:40:00.000Z',
    ]);
    expect(slots[0]).toMatchObject({ endsAt: new Date('2026-12-07T06:20:00Z'), capacity: 2 });
  });

  it('never creates a slot that runs past the template end', () => {
    const slots = generateSlots([weekdayMorning(0, { endMinute: 9 * 60 + 50 })], [], '2026-12-07', '2026-12-07');
    expect(slots).toHaveLength(2);
  });

  it('honours active_from / active_to', () => {
    const t = weekdayMorning(0, { activeFrom: '2026-12-10', activeTo: '2026-12-20' });
    const days = new Set(generateSlots([t], [], '2026-12-01', '2026-12-31').map((s) => s.startsAt.toISOString().slice(0, 10)));
    expect([...days]).toEqual(['2026-12-14']);
  });

  it('skips slots overlapping a closed period (holiday, leave, meeting)', () => {
    const closed = [{ startsAt: new Date('2026-12-07T06:10:00Z'), endsAt: new Date('2026-12-07T06:30:00Z') }];
    const slots = generateSlots([weekdayMorning(0)], closed, '2026-12-07', '2026-12-07');
    expect(slots.map((s) => s.startsAt.toISOString())).toEqual(['2026-12-07T06:40:00.000Z']);
  });

  it('de-duplicates overlapping templates by start time', () => {
    const slots = generateSlots([weekdayMorning(0), weekdayMorning(0, { capacity: 5 })], [], '2026-12-07', '2026-12-07');
    expect(slots).toHaveLength(3);
    expect(slots.every((s) => s.capacity === 2)).toBe(true);
  });
});
