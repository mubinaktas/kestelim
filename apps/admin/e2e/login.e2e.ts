/**
 * End-to-end: staff login with TOTP setup, recovery codes, forced password change, silent refresh,
 * recovery-code login, CSRF and logout — against the production build and a fake API.
 * Run: `npm run test:e2e -w apps/admin` (builds first).
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createRequire } from 'node:module';
import type { Browser, BrowserContext, Page } from 'playwright';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { startPanel } from './panel.ts';
import { totp } from './totp.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const NEW_PASSWORD = 'Kestel-Yeni-Parola-2027!';

describe('staff login', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  let recoveryCodes: string[] = [];

  before(async () => {
    api = await startFakeApi();
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    context = await browser.newContext({ locale: 'tr-TR' });
    page = await context.newPage();
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  const fillCredentials = async (password: string) => {
    await page.getByLabel('E-posta').fill(api.staff.email);
    await page.getByLabel('Parola', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Devam et' }).click();
  };

  test('the panel is closed without a session: redirect to login, keeping the target page', async () => {
    await page.goto(`${panel.url}/change-password`);
    assert.match(page.url(), /\/login\?next=%2Fchange-password$/);
    await page.getByRole('heading', { name: 'Personel girişi' }).waitFor();
  });

  test('wrong password shows a Turkish error and stays on step 1', async () => {
    await page.goto(`${panel.url}/login`);
    await fillCredentials('yanlis-parola-123');
    await page.getByRole('alert').getByText('E-posta ya da parola hatalı.').waitFor();
  });

  test('first login: QR + secret → first code activates 2FA → recovery codes shown once', async () => {
    await page.goto(`${panel.url}/login`);
    await fillCredentials(api.staff.password);
    await page.getByRole('heading', { name: 'İki adımlı doğrulamayı kurun' }).waitFor();
    await page.getByRole('img', { name: 'Doğrulama uygulaması için karekod' }).waitFor();
    assert.equal(api.calls['admin/auth/totp/setup'], 1, 'setup must be requested exactly once');

    await page.getByText('Karekodu okutamıyor musunuz?').click();
    const shownSecret = (await page.getByTestId('totp-secret').textContent())!.replace(/\s/g, '');
    assert.equal(shownSecret, api.staff.totpSecret);

    await page.getByLabel('Doğrulama kodu').fill('000000');
    await page.getByRole('button', { name: 'Doğrulamayı aç' }).click();
    await page.getByRole('alert').getByText(/Kod hatalı/).waitFor();

    await page.getByLabel('Doğrulama kodu').fill(totp(shownSecret));
    await page.getByRole('button', { name: 'Doğrulamayı aç' }).click();
    await page.getByRole('heading', { name: 'Kurtarma kodlarınızı saklayın' }).waitFor();

    recoveryCodes = await page.getByRole('list', { name: 'Kurtarma kodları' }).getByRole('listitem').allTextContents();
    assert.equal(recoveryCodes.length, 10);
    assert.deepEqual(recoveryCodes, api.staff.recoveryCodes);

    const go = page.getByRole('button', { name: 'Panele geç' });
    assert.equal(await go.isDisabled(), true, 'cannot continue before confirming the codes are saved');
    await page.getByLabel('Kodları güvenli bir yere kaydettim').check();
    await go.click();
  });

  test('temporary password: the panel forces a password change before anything else', async () => {
    await page.waitForURL(/\/change-password$/);
    await page.getByText(/geçici bir parolayla açıldı/).waitFor();

    // Tokens are httpOnly: page scripts cannot read them.
    const visible = await page.evaluate(() => document.cookie);
    assert.doesNotMatch(visible, /kt_at|kt_rt|kt_ch/);
    assert.match(visible, /kt_csrf=/);

    await page.getByLabel('Şu anki parola').fill('bu-yanlis-parola');
    await page.getByLabel('Yeni parola', { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel('Yeni parola (tekrar)').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Parolayı değiştir' }).click();
    await page.getByText('Şu anki parolanız hatalı.').waitFor();

    await page.getByLabel('Şu anki parola').fill(api.staff.password);
    await page.getByRole('button', { name: 'Parolayı değiştir' }).click();
    await page.waitForURL(/\/login\?reason=password-changed$/);
    await page.getByText('Parolanız değişti. Yeni parolanızla yeniden giriş yapın.').waitFor();
    assert.equal(api.staff.password, NEW_PASSWORD);
  });

  test('second login asks only for the TOTP code and opens the panel', async () => {
    await fillCredentials(NEW_PASSWORD);
    await page.getByRole('heading', { name: 'Doğrulama kodu' }).waitFor();
    // Wait for a fresh 30 s step: the activation code's step is already used (one-time).
    await page.waitForTimeout(31_000 - (Date.now() % 30_000));
    await page.getByLabel('Doğrulama kodu').fill(totp(api.staff.totpSecret!));
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await page.waitForURL(`${panel.url}/`);
    await page.getByText(`${api.staff.email} olarak giriş yaptınız.`).waitFor();
    await page.getByText('Rol: Birim personeli').waitFor();
  });

  test('an expired access token is refreshed silently, once for parallel requests', async () => {
    api.accessTokenExpiresIn = 32; // panel keeps the access cookie 30 s shorter → 2 s
    // Rotate once so the new short-lived access cookie is in place.
    await context.clearCookies({ name: '__Host-kt_at' });
    await page.goto(`${panel.url}/`);
    const before = api.calls['admin/auth/refresh'] ?? 0;
    await page.waitForTimeout(2_500);
    await Promise.all([page.goto(`${panel.url}/`), page.context().request.get(`${panel.url}/`)]);
    await page.getByText(`${api.staff.email} olarak giriş yaptınız.`).waitFor();
    // Two parallel requests with the same expired session → ONE rotation (a second would revoke the family).
    assert.equal((api.calls['admin/auth/refresh'] ?? 0) - before, 1);
    api.accessTokenExpiresIn = 600;
    await page.reload();
    await page.getByText(`${api.staff.email} olarak giriş yaptınız.`).waitFor();
  });

  test('state-changing panel requests without the CSRF token are rejected', async () => {
    const res = await page.context().request.post(`${panel.url}/bff/auth/logout`, { headers: { origin: panel.url } });
    assert.equal(res.status(), 403);
    assert.equal((await res.json()).code, 'CSRF_FAILED');
    const foreign = await page.context().request.post(`${panel.url}/bff/auth/logout`, { headers: { origin: 'https://evil.example' } });
    assert.equal(foreign.status(), 403);
    // Still signed in.
    await page.reload();
    await page.getByText(`${api.staff.email} olarak giriş yaptınız.`).waitFor();
  });

  test('logout ends the session; the panel is closed again', async () => {
    await page.getByRole('button', { name: 'Çıkış yap' }).click();
    await page.waitForURL(/\/login\?reason=logged-out$/);
    await page.getByText('Çıkış yaptınız.').waitFor();
    await page.goto(`${panel.url}/`);
    assert.match(page.url(), /\/login/);
  });

  test('lost phone: a recovery code signs in once and shows how many are left', async () => {
    await page.goto(`${panel.url}/login`);
    await fillCredentials(NEW_PASSWORD);
    await page.getByRole('button', { name: /kurtarma kodu kullan/ }).click();
    await page.getByLabel('Kurtarma kodu').fill(recoveryCodes[0].toUpperCase());
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await page.getByText('Kalan kurtarma kodu: 9.', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Panele geç' }).click();
    await page.waitForURL(`${panel.url}/`);
  });
});
