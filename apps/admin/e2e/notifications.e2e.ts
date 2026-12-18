/**
 * End-to-end: notification centre (K-145) against the fake API — a content editor sends to chosen neighbourhoods
 * (reach must be calculated first, a changed target makes it stale), schedules and cancels; a unit manager can only
 * reach appointment holders of their unit. All data `[ÖRNEK]`.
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
const day = (offset: number) => new Date(Date.now() + 3 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);

async function setup(role: string, extra: Record<string, unknown> = {}) {
  const api = await startFakeApi({ role: role as never, totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false, ...extra });
  const panel = await startPanel(api.url);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  return { api, panel, browser, page };
}

describe('notification centre — content editor', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setup('CONTENT_EDITOR'));
    api.content.neighborhoods.push({ id: 'nh-1', name: '[ÖRNEK] Merkez Mahallesi', source: '[ÖRNEK]', sourceCheckedAt: '2026-12-01T00:00:00.000Z' }, { id: 'nh-2', name: '[ÖRNEK] Barakfakih Mahallesi', source: '[ÖRNEK]', sourceCheckedAt: '2026-12-01T00:00:00.000Z' });
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('menu opens the centre; emergency and appointment types are not offered', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Bildirim merkezi' }).click();
    await page.getByRole('heading', { name: 'Bildirim merkezi', level: 1 }).waitFor();
    await page.getByText('Henüz bildirim yok.').waitFor();
    await page.getByText('Yeni bildirim hazırla').click();
    const types = await page.locator('#nc-category option').allTextContents();
    assert.ok(!types.some((x) => x.startsWith('Acil')), types.join());
    assert.ok(!types.includes('Randevu bilgisi'));
    const audiences = await page.locator('#nc-audience option').allTextContents();
    assert.deepEqual(audiences, ['Tüm ilçe', 'Seçilen mahalleler']);
  });

  test('neighbourhood send: preview first, stale after a change, then confirm with the number', async () => {
    await page.locator('#nc-audience').selectOption('NEIGHBORHOODS');
    await page.locator('#nc-category').selectOption('OUTAGE');
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByText('En az bir mahalle seçin.').waitFor();
    await page.getByLabel('[ÖRNEK] Merkez Mahallesi').check();
    assert.equal(await page.getByRole('button', { name: 'Bildirimi gönder' }).count(), 0, 'no send button before the preview');
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByText('100 kişiye ulaşacak (110 cihaz)').waitFor();
    assert.deepEqual(api.notifications.previews.at(-1), { category: 'OUTAGE', audience: 'NEIGHBORHOODS', neighborhoodIds: ['nh-1'] });
    await page.getByLabel('[ÖRNEK] Barakfakih Mahallesi').check();
    await page.getByText('Alıcı seçimi değişti').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Bildirimi gönder' }).count(), 0);
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByText('100 kişiye ulaşacak').waitFor();
    await page.locator('#nc-title').fill('[ÖRNEK] Su kesintisi');
    await page.locator('#nc-body').fill('[ÖRNEK] Yarın 10:00-14:00 arası su verilemeyecek.');
    await page.getByText('20/65').waitFor();
    await page.locator('#nc-link').selectOption('announcement');
    await page.getByRole('button', { name: 'Bildirimi gönder' }).click();
    await page.getByText('Bildirim 100 kişiye gönderilecek ve geri alınamaz.').waitFor();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Bildirim gönderim sırasına alındı.').waitFor();
    const row = api.notifications.campaigns[0]!;
    assert.deepEqual(row.neighborhoodIds, ['nh-1', 'nh-2']);
    assert.equal(row.linkType, 'announcement');
    assert.equal(row.status, 'SENT');
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Su kesintisi' }).getByText('Gönderildi', { exact: true }).waitFor();
  });

  test('report page shows delivery numbers', async () => {
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Su kesintisi' }).getByRole('link', { name: 'Rapor' }).click();
    await page.getByRole('heading', { name: '[ÖRNEK] Su kesintisi', level: 1 }).waitFor();
    await page.getByText('Kime: Seçilen mahalleler (2 mahalle)').waitFor();
    const row = page.locator('dl div').filter({ hasText: 'Cihaza iletildi' });
    assert.equal((await row.locator('dd').textContent())?.trim(), '108');
    assert.equal(await page.getByRole('button', { name: 'Bildirimi durdur' }).count(), 0);
  });

  test('scheduled send can be stopped before it goes out', async () => {
    await page.goto(`${panel.url}/notifications`);
    await page.getByText('Yeni bildirim hazırla').click();
    await page.locator('#nc-title').fill('[ÖRNEK] Pazar günü');
    await page.locator('#nc-body').fill('[ÖRNEK] Yarın Merkez pazarı kurulacak.');
    await page.locator('#nc-category').selectOption('MARKET_DAY');
    await page.getByLabel('İleri bir saate zamanla').check();
    await page.locator('#nc-date').fill(day(40));
    await page.locator('#nc-time').fill('08:00');
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByRole('button', { name: 'Bildirimi zamanla' }).click();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('En çok 30 gün sonrasına zamanlanabilir.').waitFor();
    await page.locator('#nc-date').fill(day(2));
    await page.getByRole('button', { name: 'Bildirimi zamanla' }).click();
    await page.getByText('saatinde yaklaşık 100 kişiye').waitFor();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Bildirim zamanlandı.').waitFor();
    const row = api.notifications.campaigns[0]!;
    assert.equal(row.status, 'SCHEDULED');
    assert.equal(row.scheduledAt, new Date(`${day(2)}T08:00:00+03:00`).toISOString());
    await page.goto(`${panel.url}/notifications/${row.id}`);
    await page.getByText('Rapor gönderim başlayınca dolar.').waitFor();
    await page.getByRole('button', { name: 'Bildirimi durdur' }).click();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Bildirim durduruldu.').waitFor();
    assert.equal(row.status, 'CANCELLED');
  });
});

describe('notification centre — unit manager', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setup('UNIT_MANAGER', { unitIds: ['u-zab'], units: [{ id: 'u-zab', name: '[ÖRNEK] Zabıta' }] }));
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('only appointment holders of own unit, with a day range', async () => {
    await page.goto(`${panel.url}/notifications`);
    await page.getByText('Yeni bildirim hazırla').click();
    assert.deepEqual(await page.locator('#nc-audience option').allTextContents(), ['Randevusu olanlar (birim ve tarih aralığı)']);
    assert.deepEqual(await page.locator('#nc-category option').allTextContents(), ['Randevu bilgisi']);
    await page.locator('#nc-from').fill(day(1));
    await page.locator('#nc-to').fill(day(0));
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByText('son gün ilk günden önce olamaz').waitFor();
    await page.locator('#nc-to').fill(day(2));
    await page.getByRole('button', { name: 'Kaç kişiye ulaşacağını hesapla' }).click();
    await page.getByText('100 kişiye ulaşacak').waitFor();
    const p = api.notifications.previews.at(-1)!;
    assert.equal(p.unitId, 'u-zab');
    assert.equal(p.windowFrom, new Date(`${day(1)}T00:00:00+03:00`).toISOString());
    assert.equal(p.windowTo, new Date(`${day(3)}T00:00:00+03:00`).toISOString());
  });
});
