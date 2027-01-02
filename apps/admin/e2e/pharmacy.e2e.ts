/**
 * End-to-end: duty pharmacy correction (K-050, K-073) as CONTENT_EDITOR against the fake API.
 * All pharmacy data here is `[ÖRNEK]` test data.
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

const DAY = '2026-12-08';

describe('duty pharmacy correction', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'CONTENT_EDITOR', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    api.pharmacies.push(
      { id: 'ph-src', name: '[ÖRNEK] KAYNAK ECZANESİ', address: '[ÖRNEK] Kestel Mah. 1', addressNote: null, phones: ['0224 000 00 01'], lat: null, lng: null, active: true, sourceManaged: true },
      { id: 'ph-man', name: '[ÖRNEK] ELLE ECZANESİ', address: '[ÖRNEK] Kestel Mah. 2', addressNote: null, phones: ['0224 000 00 02'], lat: null, lng: null, active: true, sourceManaged: false },
    );
    api.shifts.push({ id: 'sh-src', pharmacyId: 'ph-src', startsAt: `${DAY}T18:30:00+03:00`, endsAt: '2026-12-09T08:30:00+03:00', source: 'SCRAPER', updatedAt: '2026-12-08T05:30:00.000Z' });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('content editor reaches the screen from the menu; source shift is read-only', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Nöbetçi eczaneler' }).click();
    await page.waitForURL(/\/content\/pharmacies/);
    await page.goto(`${panel.url}/content/pharmacies?date=${DAY}`);
    const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] KAYNAK ECZANESİ' }).filter({ hasText: '08.12 18:30 → 09.12 08:30' });
    await item.waitFor();
    await item.getByText('Kaynaktan').first().waitFor();
    assert.equal(await item.getByRole('button', { name: 'Saatleri düzelt' }).count(), 0);
  });

  test('a pasted list is read, looked over and saved at once (K-303)', async () => {
    const before = api.shifts.length;
    await page.getByText('Nöbet listesini yapıştır').click();
    await page.getByLabel('Nöbet listesi', { exact: true }).fill('TARİH ECZANE\n20.12.2026 Pazar [ÖRNEK] Elle Eczanesi\n22.12.2026 Salı Bilinmeyen Eczanesi 09:00 20:00');
    await page.locator('#paste-from').fill('18:00');
    await page.locator('#paste-to').fill('08:30');
    await page.getByRole('button', { name: 'Listeyi oku' }).click();
    await page.getByText('Listede nöbetçisi olmayan günler: 21.12.2026').waitFor();
    await page.getByText('Kaydedilmeye hazır: 1 · Kaydedildi: 0 · Eczanesi seçilecek: 1').waitFor();
    await page.getByLabel('22.12.2026 Eczane').selectOption('ph-src');
    if (process.env.PANEL_SHOT) await page.screenshot({ path: process.env.PANEL_SHOT, fullPage: false });
    await page.getByRole('button', { name: '2 nöbeti kaydet' }).click();
    await page.getByText('Kaydedilmeye hazır: 0 · Kaydedildi: 2 · Eczanesi seçilecek: 0').waitFor();
    const added = api.shifts.slice(before);
    assert.deepEqual(added.map((x) => [x.pharmacyId, x.startsAt, x.endsAt]), [
      ['ph-man', '2026-12-20T18:00:00+03:00', '2026-12-21T08:30:00+03:00'],
      ['ph-src', '2026-12-22T09:00:00+03:00', '2026-12-22T20:00:00+03:00'],
    ]);
    await page.goto(panel.url);
    await page.getByText('Nöbetçi eczanesi girilmemiş günler:').waitFor();
    await page.getByRole('link', { name: 'Nöbet gir', exact: true }).click();
    await page.waitForURL(/content\/pharmacies\?date=/);
    await page.goto(`${panel.url}/content/pharmacies?date=${DAY}`);
    api.shifts.length = before;
    await page.reload();
  });

  test('manual shift: end before start is caught before sending; valid one appears as "Elle girildi"', async () => {
    await page.getByText('Elle nöbet gir').click();
    await page.getByLabel('Eczane', { exact: true }).selectOption('ph-man');
    await page.locator('#new-shift-st').fill('20:00');
    await page.locator('#new-shift-ed').fill(DAY);
    await page.locator('#new-shift-et').fill('19:00');
    await page.getByRole('button', { name: 'Nöbeti kaydet' }).click();
    await page.getByText('Bitiş, başlangıçtan sonra olmalı.').waitFor();
    assert.equal(api.shifts.length, 1);

    await page.locator('#new-shift-ed').fill('2026-12-09');
    await page.locator('#new-shift-et').fill('09:00');
    await page.getByRole('button', { name: 'Nöbeti kaydet' }).click();
    const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] ELLE ECZANESİ' }).filter({ hasText: '08.12 20:00 → 09.12 09:00' });
    await item.waitFor();
    await item.getByText('Elle girildi').waitFor();
    assert.equal(api.shifts.find((x) => x.pharmacyId === 'ph-man')?.startsAt, `${DAY}T20:00:00+03:00`);
  });

  test('the same manual shift again shows the Turkish conflict message', async () => {
    await page.getByLabel('Eczane', { exact: true }).selectOption('ph-man');
    await page.locator('#new-shift-st').fill('20:00');
    await page.locator('#new-shift-et').fill('09:00');
    await page.getByRole('button', { name: 'Nöbeti kaydet' }).click();
    await page.getByText(/aynı saatte başlayan elle girilmiş bir nöbet zaten var/).waitFor();
  });

  test('edit hours, then delete after confirming', async () => {
    const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] ELLE ECZANESİ' }).filter({ hasText: 'Elle girildi' });
    await item.getByRole('button', { name: 'Saatleri düzelt' }).click();
    await item.getByLabel('Bitiş saati').fill('08:00');
    await item.getByRole('button', { name: 'Nöbeti kaydet' }).click();
    await page.getByText('08.12 20:00 → 09.12 08:00').waitFor();

    const edited = page.getByRole('listitem').filter({ hasText: '08.12 20:00 → 09.12 08:00' });
    await edited.getByRole('button', { name: 'Sil' }).click();
    await edited.getByText(/silinsin mi/).waitFor();
    assert.equal(api.shifts.length, 2, 'not deleted before confirming');
    await edited.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('08.12 20:00 → 09.12 08:00').waitFor({ state: 'detached' });
    assert.equal(api.shifts.length, 1);
  });

  test('source pharmacy can only be hidden; hidden state is shown with text', async () => {
    const src = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Kestel Mah. 1' });
    assert.equal(await src.getByRole('button', { name: 'Düzenle' }).count(), 0);
    await src.getByRole('button', { name: 'Uygulamada gizle' }).click();
    await src.getByRole('button', { name: 'Evet, devam et' }).click();
    await src.getByText('Uygulamada gizli').waitFor();
    assert.equal(api.pharmacies.find((p) => p.id === 'ph-src')?.active, false);
  });

  test('add a pharmacy missing from the source: phone required, then saved', async () => {
    await page.getByText('Kaynakta olmayan eczane ekle').click();
    await page.locator('#ph-new-name').fill('[ÖRNEK] YENİ ECZANE');
    await page.locator('#ph-new-address').fill('[ÖRNEK] Kestel Mah. 3');
    await page.getByRole('button', { name: 'Eczaneyi kaydet' }).click();
    await page.getByText('En az bir telefon numarası girin.').waitFor();
    await page.locator('#ph-new-phones').fill('0224 000 00 03\n0224 000 00 03');
    await page.locator('#ph-new-lat').fill('40,2');
    await page.getByRole('button', { name: 'Eczaneyi kaydet' }).click();
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] YENİ ECZANE' }).waitFor();
    const added = api.pharmacies.find((p) => p.name === '[ÖRNEK] YENİ ECZANE');
    assert.deepEqual(added?.phones, ['0224 000 00 03']);
    assert.equal(added?.lat, 40.2);
  });

  test('a unit staff member cannot open the screen', async () => {
    api.staff.role = 'STAFF';
    await page.goto(`${panel.url}/content/pharmacies`);
    await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    api.staff.role = 'CONTENT_EDITOR';
  });
});
