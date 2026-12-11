import {
  eventStatus,
  eventTimeErrors,
  eventToIcs,
  foldIcsLine,
  geoErrors,
  reminderAt,
  rescheduledReminderAt,
} from './event-rules';

const now = new Date('2026-12-09T10:00:00Z');
const at = (iso: string) => new Date(iso);

describe('event rules', () => {
  it('status: upcoming, ongoing (3 h default length), ended, cancelled wins', () => {
    const e = { startsAt: at('2026-12-09T09:00:00Z'), endsAt: null, cancelledAt: null };
    expect(eventStatus(e, at('2026-12-09T08:59:00Z'))).toBe('UPCOMING');
    expect(eventStatus(e, at('2026-12-09T11:59:00Z'))).toBe('ONGOING');
    expect(eventStatus(e, at('2026-12-09T12:00:00Z'))).toBe('ENDED');
    expect(eventStatus({ ...e, endsAt: at('2026-12-12T00:00:00Z') }, at('2026-12-11T23:00:00Z'))).toBe('ONGOING');
    expect(eventStatus({ ...e, cancelledAt: now }, at('2026-12-09T08:00:00Z'))).toBe('CANCELLED');
  });

  it('times: end after start, at most 31 days, no mistyped years', () => {
    const ok = { startsAt: at('2026-12-20T17:00:00Z'), endsAt: at('2026-12-20T20:00:00Z') };
    expect(eventTimeErrors(ok, now, { isNew: true })).toEqual([]);
    expect(eventTimeErrors({ ...ok, endsAt: ok.startsAt }, now, { isNew: true })).toEqual(['endsAt']);
    expect(eventTimeErrors({ ...ok, endsAt: at('2027-02-01T00:00:00Z') }, now, { isNew: true })).toEqual(['endsAt']);
    expect(eventTimeErrors({ startsAt: at('2029-12-20T17:00:00Z'), endsAt: null }, now, { isNew: true })).toEqual(['startsAt']);
    // Last year's date typed by mistake is rejected for new events, kept for edits of old ones.
    const past = { startsAt: at('2025-12-20T17:00:00Z'), endsAt: null };
    expect(eventTimeErrors(past, now, { isNew: true })).toEqual(['startsAt']);
    expect(eventTimeErrors(past, now, { isNew: false })).toEqual([]);
  });

  it('geo: both or neither, inside Bursa (swapped coordinates caught)', () => {
    expect(geoErrors(null, null)).toEqual([]);
    expect(geoErrors(40.2, null)).toEqual(['lat', 'lng']);
    expect(geoErrors(40.2, 29.2)).toEqual([]);
    expect(geoErrors(29.2, 40.2)).toEqual(['lat', 'lng']);
  });

  it('reminder: fixed lead time, refused when already past', () => {
    const start = at('2026-12-10T18:00:00Z');
    expect(reminderAt(start, 1440, now)).toEqual(at('2026-12-09T18:00:00Z'));
    expect(reminderAt(at('2026-12-09T12:00:00Z'), 180, now)).toBeNull();
    expect(reminderAt(at('2026-12-09T12:00:00Z'), 60, now)).toEqual(at('2026-12-09T11:00:00Z'));
  });

  it('reschedule: keeps the lead time, fires at once if it no longer fits, nothing after start', () => {
    expect(rescheduledReminderAt(at('2026-12-11T18:00:00Z'), 1440, now)).toEqual(at('2026-12-10T18:00:00Z'));
    expect(rescheduledReminderAt(at('2026-12-09T12:00:00Z'), 1440, now)).toEqual(now);
    expect(rescheduledReminderAt(at('2026-12-09T09:00:00Z'), 60, now)).toBeNull();
  });

  it('ics: escaped, folded at 75 octets (UTF-8 safe), cancelled status', () => {
    const long = 'Ş'.repeat(100);
    for (const [i, l] of foldIcsLine(`SUMMARY:${long}`).entries()) {
      expect(Buffer.byteLength(l, 'utf8')).toBeLessThanOrEqual(75);
      if (i > 0) expect(l.startsWith(' ')).toBe(true);
    }
    const ics = eventToIcs(
      {
        id: 'e1',
        title: 'Konser; halk müziği, açık hava',
        description: 'Satır 1\nSatır 2',
        venueName: 'Kent Meydanı',
        address: null,
        lat: 40.2,
        lng: 29.2,
        startsAt: at('2026-12-20T17:00:00Z'),
        endsAt: null,
        cancelledAt: now,
      },
      now,
    );
    expect(ics).toContain('SUMMARY:Konser\\; halk müziği\\, açık hava');
    expect(ics).toContain('DESCRIPTION:Satır 1\\nSatır 2');
    expect(ics).toContain('DTEND:20261220T200000Z');
    expect(ics).toContain('STATUS:CANCELLED');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});
