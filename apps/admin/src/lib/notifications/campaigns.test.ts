import assert from 'node:assert/strict';
import { test } from 'node:test';
import { audiencesFor, campaignBody, categoriesFor, checkDraft, checkTarget, isCancellable, reachable, targetBody, targetKey, type Draft } from './campaigns.ts';

const NOW = Date.parse('2026-12-18T09:00:00Z');
const draft = (over: Partial<Draft> = {}): Draft => ({ audience: 'ALL', category: 'ANNOUNCEMENT', neighborhoodIds: [], unitId: '', windowFromDay: '', windowToDay: '', title: 'Su kesintisi', body: 'Yarın 10:00-14:00 arası su yok.', linkType: '', scheduledAt: null, ...over });

test('audiences per role follow the API (USERS is not offered)', () => {
  assert.deepEqual(audiencesFor('CONTENT_EDITOR'), ['ALL', 'NEIGHBORHOODS']);
  assert.deepEqual(audiencesFor('UNIT_MANAGER'), ['UNIT_APPOINTMENTS']);
  assert.deepEqual(audiencesFor('ADMIN'), ['ALL', 'NEIGHBORHOODS', 'UNIT_APPOINTMENTS']);
  assert.deepEqual(audiencesFor('STAFF'), []);
});

test('emergency only for administrators; appointment notices only to appointment holders', () => {
  assert.ok(!categoriesFor('CONTENT_EDITOR', 'ALL').includes('EMERGENCY'));
  assert.ok(categoriesFor('ADMIN', 'ALL').includes('EMERGENCY'));
  assert.ok(!categoriesFor('ADMIN', 'ALL').includes('APPOINTMENT'));
  assert.deepEqual(categoriesFor('UNIT_MANAGER', 'UNIT_APPOINTMENTS'), ['APPOINTMENT']);
  assert.deepEqual(categoriesFor('ADMIN', 'UNIT_APPOINTMENTS'), ['APPOINTMENT', 'EMERGENCY']);
  assert.equal(checkTarget(draft({ category: 'EMERGENCY' }), 'CONTENT_EDITOR'), 'CATEGORY');
});

test('target checks', () => {
  assert.equal(checkTarget(draft({ audience: 'NEIGHBORHOODS' }), 'CONTENT_EDITOR'), 'NEIGHBORHOODS');
  const appt = draft({ audience: 'UNIT_APPOINTMENTS', category: 'APPOINTMENT', unitId: 'u1', windowFromDay: '2026-12-20', windowToDay: '2026-12-19' });
  assert.equal(checkTarget({ ...appt, unitId: '' }, 'UNIT_MANAGER'), 'UNIT');
  assert.equal(checkTarget(appt, 'UNIT_MANAGER'), 'WINDOW');
  assert.equal(checkTarget({ ...appt, windowToDay: '2027-01-30' }, 'UNIT_MANAGER'), 'WINDOW_TOO_LONG');
  assert.equal(checkTarget({ ...appt, windowToDay: '2027-01-19' }, 'UNIT_MANAGER'), null);
});

test('text and schedule limits', () => {
  assert.equal(checkDraft(draft(), 'CONTENT_EDITOR', NOW), null);
  assert.equal(checkDraft(draft({ title: 'x'.repeat(66) }), 'CONTENT_EDITOR', NOW), 'TITLE');
  assert.equal(checkDraft(draft({ body: 'ab' }), 'CONTENT_EDITOR', NOW), 'BODY');
  assert.equal(checkDraft(draft({ scheduledAt: '2026-12-18T11:00:00+03:00' }), 'CONTENT_EDITOR', NOW), 'SCHEDULE_PAST');
  assert.equal(checkDraft(draft({ scheduledAt: '2027-01-30T10:00:00+03:00' }), 'CONTENT_EDITOR', NOW), 'SCHEDULE_FAR');
  assert.equal(checkDraft(draft({ scheduledAt: '2026-12-19T10:00:00+03:00' }), 'CONTENT_EDITOR', NOW), null);
});

test('bodies carry only the selector of the chosen audience; window is whole Istanbul days', () => {
  assert.deepEqual(targetBody(draft({ neighborhoodIds: ['n1'], unitId: 'u1' })), { category: 'ANNOUNCEMENT', audience: 'ALL' });
  assert.deepEqual(targetBody(draft({ audience: 'UNIT_APPOINTMENTS', category: 'APPOINTMENT', unitId: 'u1', windowFromDay: '2026-12-20', windowToDay: '2026-12-21' })), {
    category: 'APPOINTMENT',
    audience: 'UNIT_APPOINTMENTS',
    unitId: 'u1',
    windowFrom: '2026-12-19T21:00:00.000Z',
    windowTo: '2026-12-21T21:00:00.000Z',
  });
  assert.deepEqual(campaignBody(draft({ title: ' Başlık ', linkType: 'announcement' })), { category: 'ANNOUNCEMENT', audience: 'ALL', title: 'Başlık', body: 'Yarın 10:00-14:00 arası su yok.', linkType: 'announcement' });
  assert.equal(targetKey(draft({ title: 'a' })), targetKey(draft({ title: 'b' })));
  assert.notEqual(targetKey(draft()), targetKey(draft({ audience: 'NEIGHBORHOODS', neighborhoodIds: ['n1'] })));
});

test('reach and cancellability', () => {
  assert.equal(reachable({ usersTargeted: 100, usersOptedOut: 20, usersNoDevice: 10, devicesTargeted: 90 }), 70);
  assert.equal(isCancellable('SCHEDULED'), true);
  assert.equal(isCancellable('SENDING'), true);
  assert.equal(isCancellable('SENT'), false);
});
