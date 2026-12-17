/**
 * End-to-end: panel home with the day's summary (K-079) against the fake API: numbers come from the API, scope is
 * stated in words, attention items link to the right filtered list, a failing API does not break the page,
 * and content editors get shortcuts instead of a summary. All data is `[ÖRNEK]`.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const UNITS = [
  { id: 'u-zabita', name: '[ÖRNEK] Zabıta Müdürlüğü' },
  { id: 'u-imar', name: '[ÖRNEK] İmar ve Şehircilik Müdürlüğü' },
];
const now = Date.now();
const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();
const appt = (id: string, unitId: string, status: string, slot: string) => ({ id, unitId, slotId: slot, serviceId: 's1', status, code: id.toUpperCase(), channel: 'APP', citizen: { fullName: '[ÖRNEK] Vatandaş', phone: '+905550000000' }, note: null, completedAt: null });
const complaint = (id: string, unitId: string, over: Record<string, unknown> = {}) => ({ id, trackingNo: `KST-2026-${id}`, unitId, status: 'ASSIGNED', moderationStatus: 'CLEAN', slaBreached: false, createdAt: iso(-3600e3), satisfactionScore: null, timeline: [], ...over });

function seed(api: FakeApi) {
  // Today's slots (noon Istanbul-agnostic: use "now" so the Istanbul date equals the page's default day).
  api.slots.push({ id: 'sl-a', serviceId: 's1', startsAt: iso(0), endsAt: iso(900e3), capacity: 5, booked: 4 }, { id: 'sl-b', serviceId: 's2', startsAt: iso(0), endsAt: iso(900e3), capacity: 5, booked: 1 });
  api.appointments.push(appt('a1', 'u-zabita', 'BOOKED', 'sl-a'), appt('a2', 'u-zabita', 'COMPLETED', 'sl-a'), appt('a3', 'u-zabita', 'NO_SHOW', 'sl-a'), appt('a4', 'u-zabita', 'CANCELLED_BY_UNIT', 'sl-a'), appt('a5', 'u-imar', 'BOOKED', 'sl-b'));
  api.complaints.push(
    complaint('1', 'u-zabita', { slaBreached: true }),
    complaint('2', 'u-zabita', { satisfactionScore: 4 }),
    complaint('3', 'u-zabita', { status: 'CLOSED', satisfactionScore: 5 }),
    complaint('4', 'u-zabita', { moderationStatus: 'FLAGGED' }),
    complaint('5', 'u-imar'),
  );
}

async function setUp(role: string, unitIds: string[]) {
  const api = await startFakeApi({ role, unitIds, units: UNITS, totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
  seed(api);
  const panel = await startPanel(api.url);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await login(page, panel.url, api);
  return { api, panel, browser, page, close: async () => (await browser.close(), await panel.stop(), await api.close()) };
}

const tile = (page: Page, label: string) => page.locator('li').filter({ has: page.getByText(label, { exact: true }) }).first();

describe('panel home summary', { concurrency: false }, () => {
  let ctx: Awaited<ReturnType<typeof setUp>>;

  before(async () => {
    ctx = await setUp('STAFF', ['u-zabita']);
  });
  after(async () => ctx?.close());

  test('STAFF sees only the numbers of their own unit, with the scope in words', async () => {
    const { page } = ctx;
    await page.getByRole('heading', { name: 'Günün özeti' }).waitFor();
    await page.getByText('Yalnızca birimleriniz', { exact: true }).waitFor();
    assert.equal((await tile(page, 'Toplam').innerText()).replace(/\s+/g, ' ').trim(), '4 Toplam');
    assert.match(await tile(page, 'Bekleyen').innerText(), /^1\b/);
    assert.match(await tile(page, 'Gelmeyen').innerText(), /^1\b/);
    await page.getByText('Gelmeyenlerin oranı: %50').waitFor();
    assert.match(await tile(page, 'Açık').innerText(), /^3\b/, 'open complaints of the own unit only');
    assert.match(await tile(page, 'Süresi aşılan').innerText(), /^1\b/);
    assert.equal(await page.getByText('Denetim bekleyen').count(), 0, 'moderation is for managers');
    await page.getByText('Ortalama puan: 4,5 / 5').waitFor();
    await page.getByText('2 değerlendirme').waitFor();
  });

  test('the overdue notice links to the complaint list filtered by SLA', async () => {
    const { page, panel } = ctx;
    await page.getByText('1 şikayette cevap süresi aşıldı.').waitFor();
    await page.getByRole('link', { name: 'Süresi aşılanları aç' }).click();
    await page.waitForURL(`${panel.url}/complaints?sla=1`);
    await page.goto(panel.url);
  });

  test('day navigation shows the empty state for a day without appointments', async () => {
    const { page, panel } = ctx;
    await page.getByRole('link', { name: 'Sonraki gün' }).click();
    await page.waitForURL(/\/\?date=\d{4}-\d{2}-\d{2}/);
    await page.getByText('Bu gün için randevu yok.').waitFor();
    await page.getByRole('link', { name: 'Bugün', exact: true }).click();
    await page.waitForURL(`${panel.url}/`);
    await page.getByRole('heading', { name: 'Randevular', level: 3 }).waitFor();
  });

  test('a failing API leaves the page usable with a way to retry', async () => {
    const { page, api } = ctx;
    api.failDashboard = true;
    await page.reload();
    await page.getByText(/Günün özeti şu anda alınamadı/).waitFor();
    await page.getByRole('link', { name: 'Yenile' }).waitFor();
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Randevular' }).waitFor();
    api.failDashboard = false;
    await page.getByRole('link', { name: 'Yenile' }).click();
    await page.getByText('Yalnızca birimleriniz').waitFor();
  });

  test('a unit manager also sees the moderation queue; an administrator sees every unit', async () => {
    const { page, api, panel } = ctx;
    api.staff.role = 'UNIT_MANAGER';
    await page.goto(panel.url);
    await page.getByText('1 bildirim denetim bekliyor.').waitFor();
    assert.match(await tile(page, 'Denetim bekleyen').innerText(), /^1\b/);
    await page.getByRole('link', { name: 'Denetim kuyruğunu aç' }).waitFor();
    api.staff.role = 'ADMIN';
    await page.goto(panel.url);
    await page.getByText('Tüm birimlerin toplamı').waitFor();
    assert.match(await tile(page, 'Toplam').innerText(), /^5\b/);
    assert.match(await tile(page, 'Açık').innerText(), /^4\b/);
    api.staff.role = 'STAFF';
  });

  test('a content editor gets shortcuts and no summary request is made', async () => {
    const { page, api, panel } = ctx;
    const before = api.calls['admin/dashboard/summary'];
    api.staff.role = 'CONTENT_EDITOR';
    await page.goto(panel.url);
    await page.getByRole('heading', { name: 'Hızlı erişim' }).waitFor();
    await page.getByRole('main').getByRole('link', { name: 'Semt pazarları' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Günün özeti' }).count(), 0);
    assert.equal(api.calls['admin/dashboard/summary'], before);
    api.staff.role = 'STAFF';
  });
});
