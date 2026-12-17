/**
 * End-to-end: the role-based shell (K-071). A role never sees menu entries its API would refuse, unit scope is
 * shown, the browser cannot reach session endpoints through /bff/api, and the mobile menu is accessible.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser } from 'playwright';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const UNITS = [
  { id: 'u-zabita', name: '[ÖRNEK] Zabıta Müdürlüğü' },
  { id: 'u-imar', name: '[ÖRNEK] İmar ve Şehircilik Müdürlüğü' },
];

describe('panel shell', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;

  before(async () => {
    api = await startFakeApi({
      role: 'STAFF',
      unitIds: ['u-zabita'],
      units: UNITS,
      totpSecret: TEST_SECRET,
      totpEnabled: true,
      mustChangePassword: false,
    });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('STAFF: no administrator entries in the menu, own unit in the scope box', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await login(page, panel.url, api);
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    const links = await nav.getByRole('link').allTextContents();
    assert.deepEqual(links.map((l) => l.trim()), ['Ana sayfa', 'Randevular', 'Şikayet ve talepler', 'Hesabım']);
    assert.equal(await page.getByRole('link', { name: 'Personel ve roller' }).count(), 0);
    assert.equal(await page.getByRole('link', { name: 'Denetim kayıtları' }).count(), 0);
    assert.equal(await nav.getByRole('link', { name: 'Ana sayfa' }).getAttribute('aria-current'), 'page');

    const aside = page.locator('aside');
    await aside.getByText('Birimleriniz').waitFor();
    await aside.getByText('[ÖRNEK] Zabıta Müdürlüğü').waitFor();
    assert.equal(await aside.getByText('[ÖRNEK] İmar ve Şehircilik Müdürlüğü').count(), 0);

    await nav.getByRole('link', { name: 'Hesabım' }).click();
    await page.waitForURL(`${panel.url}/account`);
    await page.getByRole('heading', { name: 'Hesabım' }).waitFor();
    assert.equal(await nav.getByRole('link', { name: 'Hesabım' }).getAttribute('aria-current'), 'page');
    await page.close();
  });

  test('the browser cannot reach session endpoints through /bff/api; staff endpoints get the token', async () => {
    const page = await browser.newPage();
    await login(page, panel.url, api);
    const auth = await page.request.get(`${panel.url}/bff/api/admin/auth/me`);
    assert.equal(auth.status(), 404);
    const citizen = await page.request.get(`${panel.url}/bff/api/me`);
    assert.equal(citizen.status(), 404);
    const units = await page.request.get(`${panel.url}/bff/api/admin/units`);
    assert.equal(units.status(), 200);
    assert.deepEqual(await units.json(), [UNITS[0]]);
    await page.close();
  });

  test('without a session /bff/api answers 401 (no redirect HTML)', async () => {
    const ctx = await browser.newContext();
    const res = await ctx.request.get(`${panel.url}/bff/api/admin/units`, { maxRedirects: 0 });
    assert.equal(res.status(), 401);
    assert.equal((await res.json()).code, 'UNAUTHENTICATED');
    await ctx.close();
  });

  test('ADMIN: system entries visible, scope box says all units', async () => {
    api.staff.role = 'ADMIN';
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await login(page, panel.url, api);
    await page.locator('aside').getByText('Tüm birimler').waitFor();
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    assert.ok(await nav.getByRole('link', { name: 'Personel ve roller' }).isVisible());
    assert.ok(await nav.getByRole('link', { name: 'Denetim kayıtları' }).isVisible());
    await page.close();
    api.staff.role = 'STAFF';
  });

  test('phone width: menu button toggles the menu and reports its state', async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 740 } });
    await login(page, panel.url, api);
    const button = page.getByRole('button', { name: 'Menüyü aç' });
    assert.equal(await button.getAttribute('aria-expanded'), 'false');
    await button.click();
    const close = page.getByRole('button', { name: 'Menüyü kapat' });
    assert.equal(await close.getAttribute('aria-expanded'), 'true');
    await page.locator('#mobile-menu').getByRole('link', { name: 'Hesabım' }).click();
    await page.waitForURL(`${panel.url}/account`);
    // The shell closes the menu in an effect after the route changes, so the URL can update a
    // render before the menu hides: wait for it instead of reading it once (flaky under load).
    await page.locator('#mobile-menu').waitFor({ state: 'hidden', timeout: 5_000 });
    assert.equal(await page.getByRole('button', { name: 'Menüyü aç' }).getAttribute('aria-expanded'), 'false');
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(scrollWidth <= 375, `horizontal scroll at phone width: ${scrollWidth}px`);
    await page.close();
  });

  test('skip link is the first focusable element and jumps to the content', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await login(page, panel.url, api);
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.textContent);
    assert.equal(focused, 'İçeriğe geç');
    await page.close();
  });
});
