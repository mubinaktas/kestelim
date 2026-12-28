/**
 * End-to-end role matrix (K-071): for every panel role, the menu lists exactly `menuFor(role)`, every screen (menu
 * entries and their sub-screens) opens or shows "Bu sayfa için yetkiniz yok" exactly as the role gates say, a forbidden
 * screen sends no request for that module to the API, role-only buttons/links follow the same gates, and the server
 * still refuses a forbidden call made by hand through /bff/api (hiding is for clarity, the API decides). `[ÖRNEK]` data.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { canAccess, canManageAppointments, canManageComplaints, MENU, menuFor, ROLES, type Role } from '../src/lib/nav/menu.ts';
import { tr } from '../src/messages/tr.ts';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

/** Every screen and the gate that decides who may open it (same functions the pages call). */
const SCREENS: Array<{ path: string; may: (role: Role) => boolean }> = [
  ...MENU.map((m) => ({ path: m.href, may: (r: Role) => canAccess(r, m.key) })),
  { path: '/appointments/manage', may: canManageAppointments },
  { path: '/appointments/phone', may: (r) => canAccess(r, 'appointments') },
  { path: '/complaints/new', may: (r) => canAccess(r, 'complaints') },
  { path: '/complaints/map', may: (r) => canAccess(r, 'complaints') },
  { path: '/complaints/reports', may: (r) => canAccess(r, 'complaints') },
  { path: '/complaints/templates', may: canManageComplaints },
  { path: '/library/resources', may: (r) => canAccess(r, 'library') },
  { path: '/library/rules', may: (r) => canAccess(r, 'library') },
  { path: '/staff/new', may: (r) => canAccess(r, 'staff') },
];
/** Requests every signed-in page may make: the session profile and (unit-scoped roles) the scope box. */
const SHELL_CALLS = new Set(['admin/auth/me', 'admin/units']);

describe('role matrix', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({
      role: 'ADMIN',
      totpSecret: TEST_SECRET,
      totpEnabled: true,
      mustChangePassword: false,
      unitIds: ['u-1'],
      units: [{ id: 'u-1', name: '[ÖRNEK] Zabıta Müdürlüğü' }],
    });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 }, baseURL: panel.url });
    // The profile is read on every request, so one sign-in serves every role below.
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  for (const role of ROLES) {
    test(`${role}: menu is exactly menuFor(role)`, async () => {
      api.staff.role = role;
      await page.goto('/account');
      await page.locator('main h1').waitFor();
      const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
      const hrefs = await nav.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert.deepEqual(hrefs, menuFor(role).map((m) => m.href));
      assert.ok(await page.locator('header').getByText(tr.roles[role]).first().isVisible(), `role label for ${role}`);
    });

    for (const { path, may } of SCREENS) {
      const allowed = may(role);
      test(`${role} ${path}: ${allowed ? 'opens' : 'forbidden, no module request'}`, async () => {
        api.staff.role = role;
        const before = { ...api.calls };
        await page.goto(path);
        const h1 = page.locator('main h1').first();
        await h1.waitFor();
        const title = (await h1.textContent())?.trim();
        if (allowed) {
          assert.notEqual(title, tr.states.forbiddenTitle, `${role} should open ${path}`);
          return;
        }
        assert.equal(title, tr.states.forbiddenTitle, `${role} should not open ${path}`);
        assert.ok(await page.getByRole('main').getByRole('link', { name: tr.states.home }).isVisible());
        const sent = Object.keys(api.calls).filter((k) => (api.calls[k] ?? 0) > (before[k] ?? 0) && !SHELL_CALLS.has(k));
        assert.deepEqual(sent, [], `${role} ${path}: forbidden page still asked the API for ${sent.join(', ')}`);
      });
    }
  }

  test('content editors never ask for the unit list (the API refuses them)', async () => {
    api.staff.role = 'CONTENT_EDITOR';
    const before = api.calls['admin/units'] ?? 0;
    for (const path of ['/', '/content/markets', '/account', '/appointments']) {
      await page.goto(path);
      await page.locator('main h1').first().waitFor();
    }
    assert.equal(api.calls['admin/units'] ?? 0, before);
    assert.equal(await page.locator('aside').getByText(tr.scope.unitsUnavailable).count(), 0);
  });

  test('role-only links follow the gates (appointment set-up, reply templates)', async () => {
    for (const role of ['STAFF', 'UNIT_MANAGER', 'ADMIN'] as const) {
      api.staff.role = role;
      await page.goto('/appointments');
      await page.locator('main h1').waitFor();
      assert.equal(await page.getByRole('link', { name: tr.appointments.manage.link }).count(), canManageAppointments(role) ? 1 : 0, `${role} set-up link`);
      await page.goto('/complaints');
      await page.locator('main h1').waitFor();
      assert.equal(await page.getByRole('link', { name: tr.complaints.links.templates }).count(), canManageComplaints(role) ? 1 : 0, `${role} templates link`);
      assert.equal(await page.getByRole('link', { name: tr.complaints.links.onBehalf }).count(), 1, `${role} on-behalf link`);
    }
  });

  test('a forbidden call made by hand through /bff/api is refused by the API (read and write)', async () => {
    api.staff.role = 'STAFF';
    await page.goto('/account');
    const read = await page.request.get('/bff/api/admin/staff');
    assert.equal(read.status(), 403);
    assert.equal((await read.json()).code, 'FORBIDDEN');
    const write = await page.evaluate(async () => {
      const csrf = document.cookie.split('; ').find((c) => c.startsWith('kt_csrf=') || c.startsWith('__Host-kt_csrf='))?.split('=')[1] ?? '';
      const res = await fetch('/bff/api/admin/markets', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': decodeURIComponent(csrf) },
        body: JSON.stringify({ name: '[ÖRNEK] Yetkisiz pazar' }),
      });
      return { status: res.status, body: await res.json() };
    });
    assert.equal(write.status, 403, JSON.stringify(write.body));
    assert.equal(write.body.code, 'FORBIDDEN');
    assert.equal(api.content.markets.length, 0);
  });

  test('an unknown role (e.g. a citizen token) gets no menu and every screen is forbidden', async () => {
    api.staff.role = 'CITIZEN';
    for (const path of ['/', '/appointments', '/content/markets', '/staff']) {
      await page.goto(path);
      const h1 = page.locator('main h1').first();
      await h1.waitFor();
      if (path !== '/') assert.equal((await h1.textContent())?.trim(), tr.states.forbiddenTitle, path);
    }
    assert.equal(await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link').count(), 0);
    api.staff.role = 'ADMIN';
  });
});
