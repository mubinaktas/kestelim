/**
 * End-to-end: library staff screens (K-078) against the fake API — day list and door check-in (QR and spoken
 * code, time window), desks in bulk, deactivation, rules with an exam period. All data `[ÖRNEK]`.
 * Times are relative to now; a run within ~1 h of Istanbul midnight may see a reservation fall on the next day.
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
const MIN = 60_000;
const ID1 = '0190a1b2-c3d4-7e5f-8a9b-00000000000a';
const ID2 = '0190a1b2-c3d4-7e5f-8a9b-00000000000b';
const ID3 = '0190a1b2-c3d4-7e5f-8a9b-00000000000c';

describe('library staff', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({
      role: 'LIBRARY_STAFF',
      unitIds: ['u-lib'],
      units: [
        { id: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi' },
        { id: 'u-zabita', name: '[ÖRNEK] Zabıta' },
      ],
      totpSecret: TEST_SECRET,
      totpEnabled: true,
      mustChangePassword: false,
    });
    const now = Date.now();
    const iso = (ms: number) => new Date(ms).toISOString();
    const res = (id: string, code: string, start: number, name: string) => ({
      id, unitId: 'u-lib', status: 'BOOKED', code, startsAt: iso(start), endsAt: iso(start + 120 * MIN), resource: { name, zone: '[ÖRNEK] Okuma salonu' }, citizen: { fullName: `[ÖRNEK] ${name} kişisi` }, checkedInAt: null,
    });
    api.library.reservations.push(res(ID1, 'ACD347', now + 2 * MIN, 'Masa 01'), res(ID2, 'QRZ482', now - 3 * MIN, 'Masa 02'), res(ID3, 'LTE999', now + 40 * MIN, 'Masa 03'));
    api.library.resources.push({ id: 'r-1', unitId: 'u-lib', type: 'DESK', name: 'Masa 01', zone: null, floor: null, capacity: 1, features: [], active: true });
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

  const item = (name: string) => page.getByRole('listitem').filter({ hasText: name });

  test('menu shows only the library for this role; today’s list and occupancy', async () => {
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    assert.equal(await nav.getByRole('link', { name: 'Randevular' }).count(), 0);
    await nav.getByRole('link', { name: 'Kütüphane' }).click();
    await page.waitForURL(/\/library$/);
    await page.getByText('Şu an dolu masa: 0 / 1').waitFor();
    await page.getByText('Toplam 3 · Bekleniyor 3', { exact: false }).waitFor();
  });

  test('check-in by spoken code and by QR; too early is explained by the API', async () => {
    const field = page.getByLabel('Karekod ya da rezervasyon kodu');
    await field.fill('KESTELIM:APPT:1:x:ABCDEF');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Bu bir belediye randevusu karekodu', { exact: false }).waitFor();

    await field.fill('acd 347');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText(/Masa 01: giriş yapıldı/).waitFor();
    await item('Masa 01').getByText('İçeride').waitFor();
    assert.equal(await field.inputValue(), '');

    await field.fill(`KESTELIM:LIB:1:${ID2}:QRZ482`);
    await page.keyboard.press('Enter');
    await page.getByText(/Masa 02: giriş yapıldı/).waitFor();

    await field.fill('LTE999');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Giriş zamanı dışında', { exact: false }).waitFor();
    assert.equal(api.library.reservations[2].status, 'BOOKED');
  });

  test('desks in bulk, then deactivate one with confirmation', async () => {
    await page.getByRole('link', { name: 'Salon ve masalar' }).click();
    await page.waitForURL(/\/library\/resources\?unit=u-lib/);
    const form = page.getByRole('form', { name: 'Toplu masa ekle' });
    await form.getByLabel('İlk numara').fill('2');
    await form.getByLabel('Son numara').fill('1');
    await form.getByRole('button', { name: 'Ekle' }).click();
    await form.getByText('Numara aralığını kontrol edin', { exact: false }).waitFor();
    await form.getByLabel('İlk numara').fill('2');
    await form.getByLabel('Son numara').fill('4');
    await form.getByLabel('Bölge / salon (isteğe bağlı)').fill('[ÖRNEK] Sessiz salon');
    await form.getByLabel('Priz').check();
    await form.getByRole('button', { name: 'Ekle' }).click();
    await page.getByText('3 kayıt eklendi.').waitFor();
    assert.deepEqual(api.library.resources.slice(1).map((r) => [r.name, r.zone, r.features]), [
      ['Masa 2', '[ÖRNEK] Sessiz salon', ['POWER']],
      ['Masa 3', '[ÖRNEK] Sessiz salon', ['POWER']],
      ['Masa 4', '[ÖRNEK] Sessiz salon', ['POWER']],
    ]);
    const row = item('Masa 3');
    await row.getByRole('button', { name: 'Pasife al' }).click();
    await row.getByRole('button', { name: 'Evet, devam et' }).click();
    await row.getByText('Pasif', { exact: true }).waitFor();
    assert.equal(api.library.resources[2].active, false);
  });

  test('rules: out-of-range caught on the panel; exam period saved', async () => {
    await page.getByRole('link', { name: 'Kurallar' }).click();
    await page.waitForURL(/\/library\/rules/);
    await page.getByLabel('Giriş için bekleme (dk); sonra masa serbest kalır').fill('0');
    await page.getByRole('button', { name: 'Kuralları kaydet' }).click();
    await page.getByRole('alert').getByText('Giriş için bekleme (dk); sonra masa serbest kalır: izin verilen aralık 1–120.').waitFor();
    assert.equal(api.library.rules, null);

    await page.getByLabel('Giriş için bekleme (dk); sonra masa serbest kalır').fill('10');
    await page.getByRole('button', { name: 'Dönem ekle' }).click();
    await page.locator('#lr-ex-0-from').fill('2027-01-04');
    await page.locator('#lr-ex-0-to').fill('2027-01-22');
    await page.locator('#lr-ex-0-maxMinutesPerDay').fill('240');
    await page.getByRole('button', { name: 'Kuralları kaydet' }).click();
    await page.getByText('Kurallar kaydedildi.').waitFor();
    assert.equal(api.library.rules?.checkinGraceMinutes, 10);
    assert.equal(api.library.rules?.closeMinute, 1440);
    assert.deepEqual(api.library.rules?.examPeriods, [{ from: '2027-01-04', to: '2027-01-22', maxMinutesPerDay: 240 }]);
  });
});
