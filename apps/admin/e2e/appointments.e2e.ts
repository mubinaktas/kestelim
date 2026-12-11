/**
 * End-to-end: the appointment desk (K-074) as unit STAFF against the fake API — check-in by code and by QR,
 * "gelmedi", unit cancel, phone booking with Idempotency-Key. All data `[ÖRNEK]`.
 * Times are relative to now (Istanbul "today"); a run within ~1 h of midnight may skip into the next day.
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
const iso = (ms: number) => new Date(ms).toISOString();

describe('appointment desk', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({
      role: 'STAFF',
      unitIds: ['u-zabita'],
      units: [
        { id: 'u-zabita', name: '[ÖRNEK] Zabıta Müdürlüğü' },
        { id: 'u-imar', name: '[ÖRNEK] İmar Müdürlüğü' },
      ],
      totpSecret: TEST_SECRET,
      totpEnabled: true,
      mustChangePassword: false,
    });
    const now = Date.now();
    api.services.push({ id: 's1', unitId: 'u-zabita', name: '[ÖRNEK] İşyeri açma başvurusu', requiredDocuments: ['[ÖRNEK] Kimlik'], active: true, requiresAppointment: true });
    api.services.push({ id: 's2', unitId: 'u-imar', name: '[ÖRNEK] İmar durumu', requiredDocuments: [], active: true, requiresAppointment: true });
    api.slots.push(
      { id: 'sl-past', serviceId: 's1', startsAt: iso(now - 30 * MIN), endsAt: iso(now - 15 * MIN), capacity: 3, booked: 1 },
      { id: 'sl-next', serviceId: 's1', startsAt: iso(now + 30 * MIN), endsAt: iso(now + 45 * MIN), capacity: 3, booked: 3 },
      { id: 'sl-free', serviceId: 's1', startsAt: iso(now + 60 * MIN), endsAt: iso(now + 75 * MIN), capacity: 1, booked: 0 },
    );
    const appt = (id: string, slotId: string, code: string, name: string) => ({
      id, unitId: 'u-zabita', slotId, serviceId: 's1', status: 'BOOKED', code, channel: 'APP', citizen: { fullName: name, phone: '+905550000000' }, note: null, completedAt: null,
    });
    api.appointments.push(
      appt('ap-late', 'sl-past', 'LATE22', '[ÖRNEK] Geç Kalan'),
      appt('ap-code', 'sl-next', 'K7M2QX', '[ÖRNEK] Kodla Gelen'),
      appt('ap-qr', 'sl-next', 'QR3ZZZ', '[ÖRNEK] Karekodla Gelen'),
      appt('ap-cancel', 'sl-next', 'CNC444', '[ÖRNEK] İptal Edilecek'),
    );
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

  test('today’s list for the own unit; a unit out of scope cannot be chosen', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Randevular' }).click();
    await page.waitForURL(/\/appointments/);
    await item('[ÖRNEK] Kodla Gelen').waitFor();
    await page.getByText('Toplam 4 · Bekleniyor 4 · Geldi 0 · Gelmedi 0 · İptal 0').waitFor();
    await page.goto(`${panel.url}/appointments?unit=u-imar`);
    assert.equal(await page.getByLabel('Birim').inputValue(), 'u-zabita');
    assert.deepEqual(await page.getByLabel('Birim').locator('option').allTextContents(), ['[ÖRNEK] Zabıta Müdürlüğü']);
  });

  test('a mistyped code is caught on the panel, without an API attempt', async () => {
    await page.getByLabel('Karekod ya da randevu kodu').fill('ZZZZZZ');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Bu kodla bugün bekleyen bir randevu yok. Kodu kontrol edin.').waitFor();
    assert.equal(api.calls['admin/appointments/check-in'] ?? 0, 0);
  });

  test('check-in by the spoken code (lower case, spaces) and by a scanned QR', async () => {
    await page.getByLabel('Karekod ya da randevu kodu').fill('k7m 2qx');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText(/\[ÖRNEK\] Kodla Gelen geldi olarak işaretlendi/).waitFor();
    await item('[ÖRNEK] Kodla Gelen').getByText('Geldi', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Karekod ya da randevu kodu').inputValue(), '', 'field cleared for the next person');

    await page.getByLabel('Karekod ya da randevu kodu').fill('KESTELIM:APPT:1:ap-qr:QR3ZZZ');
    await page.keyboard.press('Enter'); // QR readers end with Enter
    await page.getByText(/\[ÖRNEK\] Karekodla Gelen geldi olarak işaretlendi/).waitFor();
    assert.equal(api.appointments.find((a) => a.id === 'ap-qr')?.status, 'COMPLETED');
  });

  test('"gelmedi" is offered only after the start time and asks first', async () => {
    assert.equal(await item('[ÖRNEK] İptal Edilecek').getByRole('button', { name: 'Gelmedi' }).count(), 0);
    const late = item('[ÖRNEK] Geç Kalan');
    await late.getByRole('button', { name: 'Gelmedi' }).click();
    await late.getByText(/geçici randevu kısıtı/).waitFor();
    await late.getByRole('button', { name: 'Evet, devam et' }).click();
    await late.getByText('Gelmedi', { exact: true }).waitFor();
    assert.equal(api.appointments.find((a) => a.id === 'ap-late')?.status, 'NO_SHOW');
  });

  test('unit cancel needs a reason for the citizen', async () => {
    const row = item('[ÖRNEK] İptal Edilecek');
    await row.getByRole('button', { name: 'İptal et' }).click();
    await row.getByLabel('İptal nedeni (vatandaşa bildirilir)').fill('[ÖRNEK] Birim toplantısı');
    await row.getByRole('button', { name: 'Randevuyu iptal et ve bildir' }).click();
    await page.getByText('Randevu iptal edildi; vatandaşa bildirim gönderildi.').waitFor();
    await row.getByText('Birim iptal etti').waitFor();
  });

  test('phone booking: full slots disabled, invalid phone explained, one booking per attempt', async () => {
    await page.getByRole('link', { name: 'Telefonla / gişede randevu' }).click();
    await page.waitForURL(/\/appointments\/phone/);
    await page.getByText('[ÖRNEK] Kimlik').waitFor();
    assert.equal(await page.getByRole('radio').nth(1).isDisabled(), true, 'full slot');
    assert.equal(await page.getByRole('radio').nth(0).isDisabled(), true, 'past slot');

    await page.getByText('1 yer').click();
    await page.getByLabel('Vatandaşın cep telefonu').fill('12345');
    await page.getByLabel('Ad soyad').fill('[ÖRNEK] Telefonla Arayan');
    await page.getByRole('button', { name: 'Randevuyu oluştur' }).click();
    await page.getByText('Geçerli bir Türkiye cep telefonu numarası girin.').waitFor();

    await page.getByLabel('Vatandaşın cep telefonu').fill('0555 111 22 33');
    const submit = page.getByRole('button', { name: 'Randevuyu oluştur' });
    await submit.dblclick();
    await page.getByText(/Randevu oluşturuldu. Vatandaşa kodu okuyun/).waitFor();
    const created = api.appointments.filter((a) => a.channel === 'PHONE');
    assert.equal(created.length, 1, 'double click must not book twice');
    assert.equal(created[0].citizen.phone, '+905551112233');
  });

  test('another day: the list is shown but check-in is for the appointment day only', async () => {
    await page.goto(`${panel.url}/appointments?date=2030-01-02`);
    await page.getByText('Doğrulama yalnızca randevu gününde yapılabilir; bugünün listesine geçin.').waitFor();
    await page.getByText('Bu gün için randevu yok.').waitFor();
  });
});
