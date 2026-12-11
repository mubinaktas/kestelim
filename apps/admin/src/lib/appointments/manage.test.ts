import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  closureRange,
  hhmmToMinutes,
  minutesToHhmm,
  overlappingRows,
  parseDocuments,
  parseRules,
  rulesToForm,
  slotsPerDay,
  sortRows,
  templateProblems,
  toDto,
  toRow,
  unusedMinutes,
  type TemplateRow,
} from './manage.ts';

const row = (o: Partial<TemplateRow> = {}): TemplateRow => ({
  weekday: 0,
  start: '08:30',
  end: '12:00',
  slotMinutes: 20,
  capacity: 2,
  activeFrom: '2026-12-08',
  activeTo: '',
  ...o,
});

test('HH:mm ↔ minutes, including end of day', () => {
  assert.equal(hhmmToMinutes('08:30'), 510);
  assert.equal(hhmmToMinutes('8.30'), 510);
  assert.equal(hhmmToMinutes('24:00'), 1440);
  assert.equal(hhmmToMinutes('24:30'), null);
  assert.equal(hhmmToMinutes('12:60'), null);
  assert.equal(hhmmToMinutes('abc'), null);
  assert.equal(minutesToHhmm(510), '08:30');
  assert.equal(minutesToHhmm(1440), '24:00');
});

test('API template ↔ form row round trip (dates from ISO timestamps)', () => {
  const r = toRow({ weekday: 2, startMinute: 780, endMinute: 1050, slotMinutes: 15, capacity: 1, activeFrom: '2026-12-08T00:00:00.000Z', activeTo: null });
  assert.deepEqual(r, { weekday: 2, start: '13:00', end: '17:30', slotMinutes: 15, capacity: 1, activeFrom: '2026-12-08', activeTo: '' });
  assert.deepEqual(toDto(r), { weekday: 2, startMinute: 780, endMinute: 1050, slotMinutes: 15, capacity: 1, activeFrom: '2026-12-08' });
  assert.equal(toDto({ ...r, activeTo: '2027-06-30' }).activeTo, '2027-06-30');
});

test('template rules mirror the API', () => {
  assert.deepEqual(templateProblems(row()), []);
  assert.deepEqual(templateProblems(row({ end: '08:00' })), ['END_BEFORE_START']);
  assert.deepEqual(templateProblems(row({ start: '8' })), ['TIME']);
  assert.deepEqual(templateProblems(row({ slotMinutes: 4 })), ['SLOT_LENGTH']);
  assert.deepEqual(templateProblems(row({ start: '08:00', end: '08:30', slotMinutes: 45 })), ['SLOT_TOO_LONG']);
  assert.deepEqual(templateProblems(row({ capacity: 0 })), ['CAPACITY']);
  assert.deepEqual(templateProblems(row({ capacity: 1.5 })), ['CAPACITY']);
  assert.deepEqual(templateProblems(row({ activeFrom: '' })), ['ACTIVE_FROM']);
  assert.deepEqual(templateProblems(row({ activeTo: '2026-12-01' })), ['ACTIVE_TO']);
  assert.deepEqual(templateProblems(row({ weekday: 7 })), ['WEEKDAY']);
  assert.deepEqual(templateProblems(row({ start: '23:00', end: '24:00', slotMinutes: 30 })), []);
});

test('slots per day drop a last slot that would run past the end', () => {
  assert.equal(slotsPerDay(row()), 10);
  assert.equal(unusedMinutes(row()), 10);
  assert.equal(slotsPerDay(row({ start: '13:00', end: '17:00', slotMinutes: 30 })), 8);
  assert.equal(unusedMinutes(row({ start: '13:00', end: '17:00', slotMinutes: 30 })), 0);
  assert.equal(slotsPerDay(row({ end: 'x' })), 0);
});

test('overlap warning: same weekday, overlapping hours and validity', () => {
  const rows = [
    row(),
    row({ start: '11:00', end: '13:00' }),
    row({ start: '13:00', end: '17:00' }),
    row({ weekday: 1 }),
    row({ start: '09:00', end: '10:00', activeFrom: '2027-01-01' }),
  ];
  assert.deepEqual(overlappingRows(rows), [[0, 1], [0, 4]]);
  assert.deepEqual(overlappingRows([row({ activeTo: '2026-12-31' }), row({ activeFrom: '2027-01-01' })]), []);
});

test('rows sort by weekday then start', () => {
  const sorted = sortRows([row({ weekday: 2 }), row({ start: '13:00', end: '17:00' }), row()]);
  assert.deepEqual(sorted.map((r) => `${r.weekday} ${r.start}`), ['0 08:30', '0 13:00', '2 08:30']);
});

test('booking rules: empty = default (left out), out of range rejected', () => {
  assert.deepEqual(parseRules({ maxPerDay: '3', cancelMinMinutes: ' ', bookAheadDays: '0', noShowLimit: '2.5', noShowBlockDays: '0' }), {
    rules: { maxPerDay: 3, noShowBlockDays: 0 },
    invalid: ['bookAheadDays', 'noShowLimit'],
  });
  assert.deepEqual(rulesToForm({ maxPerDay: 3, unknown: 5, bookAheadDays: 'x' }), { maxPerDay: '3' });
  assert.deepEqual(rulesToForm(null), {});
});

test('documents: one per line, bullets and repeats dropped, API limits', () => {
  const d = parseDocuments('- Nüfus cüzdanı\n\n• Tapu fotokopisi\nnüfus cüzdanı\n  ');
  assert.deepEqual(d, { documents: ['Nüfus cüzdanı', 'Tapu fotokopisi'], tooMany: false, tooLong: false });
  assert.equal(parseDocuments(Array.from({ length: 31 }, (_, i) => `Belge ${i}`).join('\n')).tooMany, true);
  assert.equal(parseDocuments('x'.repeat(201)).tooLong, true);
});

test('closure: whole day by default, Istanbul wall clock, end after start, reason required', () => {
  assert.deepEqual(closureRange({ fromDate: '2026-12-31', fromTime: '', toDate: '', toTime: '', reason: ' Yılbaşı tatili ' }), {
    startsAt: '2026-12-30T21:00:00.000Z',
    endsAt: '2026-12-31T21:00:00.000Z',
    reason: 'Yılbaşı tatili',
  });
  assert.deepEqual(closureRange({ fromDate: '2026-12-10', fromTime: '13:00', toDate: '2026-12-10', toTime: '15:30', reason: 'Toplantı' }), {
    startsAt: '2026-12-10T10:00:00.000Z',
    endsAt: '2026-12-10T12:30:00.000Z',
    reason: 'Toplantı',
  });
  assert.deepEqual(closureRange({ fromDate: '', fromTime: '', toDate: '', toTime: '', reason: 'Toplantı' }), { problem: 'INCOMPLETE' });
  assert.deepEqual(closureRange({ fromDate: '2026-12-10', fromTime: '15:00', toDate: '2026-12-10', toTime: '13:00', reason: 'Toplantı' }), { problem: 'END_BEFORE_START' });
  assert.deepEqual(closureRange({ fromDate: '2026-12-10', fromTime: '', toDate: '', toTime: '', reason: 'ab' }), { problem: 'REASON' });
});
