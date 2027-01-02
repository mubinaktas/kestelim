import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateIn, endDay, hoursIn, missingDays, readPastedList } from './paste-list.ts';

const today = '2027-01-02';
const all = [
  { id: 'a', name: '[ÖRNEK] IŞIK ECZANESİ' },
  { id: 'b', name: 'Çınar Eczanesi' },
  { id: 'c', name: 'AY ECZANESİ' },
  { id: 'd', name: 'AY IŞIĞI ECZANESİ' },
].map((p) => ({ ...p, name: p.name.replace('[ÖRNEK] ', '') }));
const read = (t: string) => readPastedList(t, all, today, '18:30', '08:30');

test('dates as people write them', () => {
  for (const t of ['03.01.2027 Cumartesi', '3/1/2027', '3.1.27', '3 Ocak 2027', '2027-01-03', 'Pazar 3 OCAK']) assert.equal(dateIn(t, today), '2027-01-03', t);
  assert.equal(dateIn('30 Aralık', today), '2026-12-30');
  assert.equal(dateIn('31.02.2027', today), null);
  assert.equal(dateIn('Nöbet listesi', today), null);
});

test('a table from a spreadsheet and a list from a letter', () => {
  const r = read('TARİH\tECZANE\n03.01.2027\tPazar\tIŞIK ECZANESİ\n04.01.2027\tPazartesi\tçınar ecz.\n\n5 Ocak 2027 Salı - Ay Işığı Eczanesi');
  assert.deepEqual(r.duties.map((d) => [d.date, d.pharmacyId]), [['2027-01-03', 'a'], ['2027-01-04', 'b'], ['2027-01-05', 'd']]);
  assert.equal(r.unread.length, 0);
  assert.equal(r.duties[0]!.startTime, '18:30');
});

test('two pharmacies on one line are two duties; the same line twice is one', () => {
  assert.deepEqual(read('03.01.2027 Işık Eczanesi, Çınar Eczanesi').duties.map((d) => d.pharmacyId).sort(), ['a', 'b']);
  assert.equal(read('03.01.2027 Işık\n03.01.2027 Işık').duties.length, 1);
});

test('hours in the line win over the ones above; a dotted date is no hour', () => {
  assert.deepEqual(hoursIn('03.01.2027 09:00 - 9:30 Işık'), ['09:00', '09:30']);
  assert.equal(hoursIn('03.01.2027 Işık'), null);
  const d = read('03.01.2027 Işık 08:30 20:00').duties[0]!;
  assert.deepEqual([d.startTime, d.endTime, endDay(d)], ['08:30', '20:00', '2027-01-03']);
  assert.equal(endDay(read('03.01.2027 Işık').duties[0]!), '2027-01-04');
});

test('an unknown name is kept open, not guessed; a line without a date is reported', () => {
  const r = read('03.01.2027 Bilinmeyen Eczanesi\n0224 000 00 00 Işık');
  assert.deepEqual(r.duties.map((d) => d.pharmacyId), ['']);
  assert.deepEqual(r.unread, [{ line: 2, text: '0224 000 00 00 Işık' }]);
  const twins = readPastedList('03.01.2027 Işık', [{ id: '1', name: 'IŞIK ECZANESİ' }, { id: '2', name: 'Işık Eczanesi' }], today, '18:30', '08:30');
  assert.deepEqual(twins.duties.map((d) => d.pharmacyId), ['']);
});

test('days nobody is named for are told', () => {
  assert.deepEqual(missingDays(read('03.01.2027 Işık\n06.01.2027 Çınar').duties), ['2027-01-04', '2027-01-05']);
  assert.deepEqual(missingDays([]), []);
});
