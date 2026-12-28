/**
 * End-to-end: staff & role management and the audit viewer (K-072), as ADMIN, against the fake API.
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

describe('staff management', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({
      role: 'ADMIN',
      fullName: '[ÖRNEK] Bilgi İşlem Yöneticisi',
      units: UNITS,
      totpSecret: TEST_SECRET,
      totpEnabled: true,
      mustChangePassword: false,
    });
    api.others.push({
      id: 'staff-super',
      email: 'sistem@example.org',
      fullName: '[ÖRNEK] Sistem Yöneticisi',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      unitIds: [],
      totpEnabled: true,
      mustChangePassword: false,
      locked: false,
      lastLoginAt: '2026-12-08T06:00:00.000Z',
    });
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

  test('ADMIN sees the system entries in the menu', async () => {
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    await nav.getByRole('link', { name: 'Personel ve roller' }).click();
    await page.waitForURL(`${panel.url}/staff`);
    await page.getByRole('heading', { name: 'Personel ve roller' }).waitFor();
    await page.getByRole('row', { name: /Sistem Yöneticisi/ }).waitFor();
    assert.ok(await nav.getByRole('link', { name: 'Denetim kayıtları' }).isVisible());
  });

  test('new account: admin roles are not offered, units required, temporary password shown once', async () => {
    await page.getByRole('link', { name: 'Yeni personel' }).click();
    await page.waitForURL(`${panel.url}/staff/new`);
    const roles = await page.getByLabel('Rol').locator('option').allTextContents();
    assert.deepEqual(roles, ['Birim personeli', 'Birim müdürü', 'İçerik editörü', 'Kütüphane görevlisi']);

    await page.getByLabel('Kurum e-postası').fill('zabita.personel@example.org');
    await page.getByLabel('Ad soyad').fill('[ÖRNEK] Zabıta Personeli');
    await page.getByRole('button', { name: 'Hesabı aç' }).click();
    await page.getByText('Bu rol için en az bir birim seçin.').waitFor();
    assert.equal(api.others.length, 1, 'nothing sent without a unit');

    await page.getByLabel('[ÖRNEK] Zabıta Müdürlüğü').check();
    await page.getByRole('button', { name: 'Hesabı aç' }).click();
    await page.getByText('Hesap açıldı').waitFor();
    const pw = await page.getByTestId('temporary-password').textContent();
    assert.match(pw ?? '', /^Gecici-/);
    const created = api.others.find((o) => o.email === 'zabita.personel@example.org');
    assert.deepEqual(created?.unitIds, ['u-zabita']);
    assert.equal(created?.role, 'STAFF');
  });

  test('content editor needs no unit; the unit list disappears', async () => {
    await page.goto(`${panel.url}/staff/new`);
    await page.getByLabel('Rol').selectOption('CONTENT_EDITOR');
    await page.getByText('Bu rol birime bağlı değildir.').waitFor();
    assert.equal(await page.getByLabel('[ÖRNEK] Zabıta Müdürlüğü').count(), 0);
  });

  test('edit sends only changed fields; reset 2FA asks for confirmation first', async () => {
    await page.goto(`${panel.url}/staff`);
    await page.getByRole('link', { name: '[ÖRNEK] Zabıta Personeli' }).click();
    await page.getByRole('heading', { name: /Personel: \[ÖRNEK\] Zabıta Personeli/ }).waitFor();

    await page.getByLabel('Rol').selectOption('UNIT_MANAGER');
    await page.getByRole('button', { name: 'Değişiklikleri kaydet' }).click();
    await page.getByText(/Değişiklikler kaydedildi/).waitFor();
    const updated = api.audit.find((a) => a.action === 'STAFF_UPDATED');
    assert.deepEqual(updated?.diff, { role: 'UNIT_MANAGER' });

    await page.getByRole('button', { name: 'İki adımlı doğrulamayı sıfırla' }).click();
    assert.equal(api.audit.some((a) => a.action === 'STAFF_2FA_RESET'), false, 'not before confirming');
    await page.getByText(/telefonunu kaybettiyse/).waitFor();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText(/İki adımlı doğrulama sıfırlandı/).waitFor();
    assert.ok(api.audit.some((a) => a.action === 'STAFF_2FA_RESET'));
  });

  test('ADMIN cannot manage a SUPER_ADMIN: read-only, no actions', async () => {
    await page.goto(`${panel.url}/staff/staff-super`);
    await page.getByText(/yönetici hesaplarını yalnızca sistem yöneticisi değiştirir/).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Değişiklikleri kaydet' }).isDisabled(), true);
    assert.equal(await page.getByRole('button', { name: 'Geçici parola ver' }).count(), 0);
  });

  test('audit log lists the actions with the actor’s name and filters by person', async () => {
    await page.goto(`${panel.url}/audit`);
    await page.getByRole('heading', { name: 'Denetim kayıtları' }).waitFor();
    const rows = page.getByRole('row');
    await rows.filter({ hasText: 'İki adımlı doğrulama sıfırlandı' }).first().waitFor();
    assert.ok(await rows.filter({ hasText: '[ÖRNEK] Bilgi İşlem Yöneticisi' }).count() >= 3);

    await page.getByLabel('İşlem', { exact: true }).selectOption({ label: 'Personel eklendi' });
    await page.getByRole('button', { name: 'Uygula' }).click();
    await page.waitForURL(/action=STAFF_CREATED/);
    // The rows stream in after the page: wait for the filtered table, not only for its address.
    await rows.filter({ hasText: 'İki adımlı doğrulama sıfırlandı' }).first().waitFor({ state: 'detached' });
    await rows.filter({ hasText: 'Personel eklendi' }).first().waitFor();
    assert.equal(await rows.count(), 2, 'the heading row and the one entry');

    await page.getByLabel('İşlem', { exact: true }).selectOption({ label: 'Anket silindi' });
    await page.getByRole('button', { name: 'Uygula' }).click();
    await page.getByText('Bu süzgece uyan kayıt yok.').waitFor();
  });

  test('a non-admin who types /staff gets the "no permission" page, not data', async () => {
    api.staff.role = 'STAFF';
    await page.goto(`${panel.url}/staff`);
    await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    await page.goto(`${panel.url}/audit`);
    await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    api.staff.role = 'ADMIN';
  });
});
