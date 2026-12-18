/**
 * End-to-end: reports screen (K-146) against the fake API — appointment & library usage by week/month/range,
 * downloads, complaint satisfaction for roles that may see complaints, none for library staff; satisfaction trend
 * (K-160) by week/month with unit/category breakdown and the few-ratings note. All data `[ÖRNEK]`.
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

async function setup(role: string, extra: Record<string, unknown>) {
  const api = await startFakeApi({ role: role as never, totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false, ...extra });
  const panel = await startPanel(api.url);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await login(page, panel.url, api);
  return { api, panel, browser, page };
}

describe('reports — unit manager', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setup('UNIT_MANAGER', { unitIds: ['u-1', 'u-2'], units: [{ id: 'u-1', name: '[ÖRNEK] Zabıta' }, { id: 'u-2', name: '[ÖRNEK] İmar' }] }));
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('menu opens this week: tiles, channels, busiest hours, library, satisfaction', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Raporlar' }).click();
    await page.getByRole('heading', { name: 'Raporlar', level: 1 }).waitFor();
    const tile = (name: string) => page.locator('dl > div').filter({ hasText: name }).locator('dd');
    assert.equal(await tile('Toplam randevu').textContent(), '12');
    assert.equal(await tile('Doluluk').textContent(), '%50');
    assert.equal(await tile('Gelmeme oranı').textContent(), '%13');
    await page.getByRole('row', { name: /Telefonla/ }).getByText('2').waitFor();
    const hours = page.getByRole('table', { name: 'En yoğun saatler' });
    assert.deepEqual((await hours.locator('tbody th').allTextContents()), ['09:00–10:00', '10:00–11:00', '14:00–15:00']);
    await page.getByRole('row', { name: /\[ÖRNEK\] Kent Kütüphanesi/ }).getByText('49,5').waitFor();
    await page.getByText('Ortalama puan: 4,5 / 5 (2 puan)').waitFor();
    await page.getByText('1 puan (%50)').first().waitFor();
    const key = Object.keys(api.calls).find((k) => k.startsWith('appointment-report '))!;
    const [, from, to] = key.split(' ');
    assert.equal(new Date(`${from}T00:00:00Z`).getUTCDay(), 1, 'week starts on Monday');
    assert.ok(api.calls[`summary ${from} ${to}`], 'satisfaction uses the same range');
  });

  test('previous period, month view and unit filter go to the API', async () => {
    await page.getByRole('link', { name: 'Önceki dönem' }).click();
    await page.waitForURL(/period=week/);
    await page.locator('#rp-period').selectOption('month');
    await page.locator('#rp-date').fill('2026-11-15');
    await page.locator('#rp-unit').selectOption('u-2');
    await page.getByRole('button', { name: 'Göster' }).click();
    await page.getByText('01.11.2026 – 30.11.2026').waitFor();
    assert.ok(api.calls['appointment-report 2026-11-01 2026-11-30 u-2']);
  });

  test('a broken custom range falls back to this week with a note', async () => {
    await page.goto(`${panel.url}/reports?period=custom&from=2026-12-10&to=2026-12-01`);
    await page.getByText('Tarih aralığı geçersizdi').waitFor();
    await page.goto(`${panel.url}/reports?period=custom&from=2026-10-01&to=2026-10-15`);
    await page.getByText('01.10.2026 – 15.10.2026').waitFor();
    assert.equal(await page.getByRole('link', { name: 'Önceki dönem' }).count(), 0);
  });

  test('downloads pass through the panel with the same range', async () => {
    const href = await page.getByRole('link', { name: 'Hizmet tablosu (CSV)' }).getAttribute('href');
    assert.equal(href, '/bff/api/admin/appointment-reports/export.csv?from=2026-10-01&to=2026-10-15');
    const body = await page.evaluate(async (u) => (await fetch(u)).text(), href!);
    assert.match(body, /Birim;Hizmet;Toplam/);
    assert.equal(await page.getByRole('link', { name: 'Tam rapor (Excel)' }).getAttribute('href'), '/bff/api/admin/appointment-reports/export.xlsx?from=2026-10-01&to=2026-10-15');
  });
  test('satisfaction trend: monthly by default, chart + table, few-ratings note, unit and category breakdown (K-160)', async () => {
    await page.goto(`${panel.url}/reports`);
    await page.getByRole('link', { name: 'Memnuniyet eğilimi', exact: true }).click();
    await page.getByRole('heading', { name: 'Memnuniyet eğilimi', level: 1 }).waitFor();
    assert.ok(api.calls['satisfaction-trend month 6 '], 'API defaults: 6 months, all of my units');
    const table = page.getByRole('table', { name: 'Dönemlere göre ortalama puan' });
    assert.equal(await table.locator('tbody tr').count(), 6);
    // Oldest month: appointments rest on 3 ratings → flagged; second month has no appointment ratings → "—".
    const rows = table.locator('tbody tr');
    assert.match((await rows.nth(0).textContent()) ?? '', /4,0 \(3 puan · az veri\)/);
    assert.match((await rows.nth(1).locator('td').nth(1).textContent()) ?? '', /^—$/);
    await page.getByText('“Az veri” yazan ortalamalar').waitFor();
    // The chart is decorative (numbers are in the table); the appointment line breaks at the empty month.
    assert.equal(await page.getByTestId('trend-chart').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('[data-series="appointments"]').count(), 2);
    await page.getByRole('row', { name: /\[ÖRNEK\] İmar/ }).getByText('2,5 (2 puan · az veri)').waitFor();
    await page.getByRole('row', { name: /\[ÖRNEK\] Aydınlatma/ }).getByText('4,7 (3 puan · az veri)').waitFor();
    assert.equal(await page.getByRole('row', { name: /Kent Kütüphanesi/ }).count(), 0, 'units outside my scope are not shown');
  });

  test('satisfaction trend: weekly, 12 periods, one unit — goes to the API', async () => {
    await page.locator('#st-period').selectOption('week');
    await page.locator('#st-count').selectOption('12');
    await page.locator('#st-unit').selectOption('u-2');
    await page.getByRole('button', { name: 'Göster' }).click();
    await page.waitForURL(/trend=week/);
    await page.getByRole('table', { name: 'Dönemlere göre ortalama puan' }).locator('tbody tr').nth(11).waitFor();
    assert.ok(api.calls['satisfaction-trend week 12 u-2']);
    assert.equal(await page.getByRole('table', { name: 'Birimlere göre (tüm dönemler)' }).locator('tbody tr').count(), 1);
    const first = await page.getByRole('table', { name: 'Dönemlere göre ortalama puan' }).locator('tbody th').first().textContent();
    assert.match(first ?? '', /^\d{2}\.\d{2}–\d{2}\.\d{2}\.\d{4}$/, 'week label is a date range');
  });

  test('satisfaction trend: no ratings yet, and an API error, both leave the page usable', async () => {
    api.satisfactionEmpty = true;
    await page.goto(`${panel.url}/reports/satisfaction`);
    await page.getByText('Bu dönemlerde hiç puan verilmedi.').waitFor();
    assert.equal(await page.getByTestId('trend-chart').count(), 0);
    api.satisfactionEmpty = false;
    api.failTrend = true;
    await page.goto(`${panel.url}/reports/satisfaction`);
    await page.locator('main').getByRole('alert').waitFor();
    await page.getByRole('link', { name: 'Raporlara dön' }).waitFor();
    api.failTrend = false;
  });
});

describe('reports — library staff', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setup('LIBRARY_STAFF', { unitIds: ['u-lib'], units: [{ id: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi' }] }));
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('sees usage but no complaint satisfaction (not their module)', async () => {
    await page.goto(`${panel.url}/reports`);
    await page.getByRole('heading', { name: 'Kütüphane kullanımı' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Vatandaş memnuniyeti (şikayet/talep)' }).count(), 0);
    assert.equal(await page.locator('#rp-unit').count(), 0, 'one unit: no unit picker');
    assert.ok(!Object.keys(api.calls).some((k) => k.startsWith('summary ')));
  });

  test('library staff sees the trend for their library only (no complaint categories)', async () => {
    await page.goto(`${panel.url}/reports/satisfaction`);
    await page.getByRole('row', { name: /\[ÖRNEK\] Kent Kütüphanesi/ }).getByText('4,6 (60 puan)').waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Şikayet kategorilerine göre (tüm dönemler)' }).count(), 0);
    assert.equal(await page.locator('#st-unit').count(), 0);
  });
});
