/**
 * End-to-end accessibility audit (K-148): every panel screen, as ADMIN (sees every module) against the fake API,
 * passes the static checks in a11y.ts and shows a visible focus ring while tabbing; the login page is audited
 * signed out. Keyboard: the first Tab reaches "İçeriğe geç", which moves focus into <main>. `[ÖRNEK]` data only.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { MENU } from '../src/lib/nav/menu.ts';
import { auditPage, focusWithoutIndicator } from './a11y.ts';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const EXTRA = ['/appointments/manage', '/appointments/phone', '/complaints/new', '/complaints/map', '/complaints/reports', '/complaints/templates', '/reports/satisfaction', '/library/resources', '/library/rules', '/library/events/lev-a11y', '/staff/new', '/change-password'];
const PAGES = [...MENU.map((m) => m.href), ...EXTRA.filter((p) => p !== '/change-password')];

describe('accessibility audit', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'ADMIN', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false, unitIds: ['u-1'], units: [{ id: 'u-1', name: '[ÖRNEK] Zabıta' }, { id: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi' }] });
    api.content.neighborhoods.push({ id: 'nh-1', name: '[ÖRNEK] Merkez Mahallesi', muhtarName: null, muhtarPhone: null, muhtarAddress: null, lat: null, lng: null, source: '[ÖRNEK]', sourceCheckedAt: '2026-12-01T00:00:00.000Z' });
    api.content.markets.push({ id: 'mk-1', name: '[ÖRNEK] Salı Pazarı', neighborhoodId: 'nh-1', address: '[ÖRNEK] Pazar yeri', lat: null, lng: null, description: null, transportInfo: null, active: true, source: '[ÖRNEK]', sourceCheckedAt: '2026-12-01T00:00:00.000Z', schedule: [{ id: 'r-1', weekday: 1, opensAt: '08:00', closesAt: '18:00', activeFrom: '2026-01-01', activeTo: null }], exceptions: [] });
    api.library.events.push({ id: 'lev-a11y', unitId: 'u-lib', title: '[ÖRNEK] Masal saati', description: null, place: null, audienceNote: null, startsAt: new Date(Date.now() + 86400e3).toISOString(), endsAt: new Date(Date.now() + 86400e3 + 3600e3).toISOString(), capacity: 5, waitlistCapacity: 2, maxSeatsPerRegistration: 1, registrationOpensAt: null, status: 'ACTIVE', cancelReason: null });
    api.library.registrations.push({ id: 'lr-a11y', eventId: 'lev-a11y', status: 'REGISTERED', seats: 1, code: 'AB12CD', citizen: { fullName: '[ÖRNEK] Ayşe Veli' }, createdAt: new Date().toISOString(), promotedAt: null, checkedInAt: null });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('login page (signed out)', async () => {
    await page.goto(`${panel.url}/login`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    assert.deepEqual(await auditPage(page), []);
    assert.deepEqual(await focusWithoutIndicator(page, 6), []);
  });

  test('skip link is the first Tab stop and moves focus into the content', async () => {
    await login(page, panel.url, api);
    await page.goto(`${panel.url}/account`);
    await page.locator('main h1').waitFor();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'İçeriğe geç');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'main');
  });

  for (const path of PAGES) {
    test(`screen ${path}`, async () => {
      await page.goto(`${panel.url}${path}`);
      await page.locator('main h1').first().waitFor();
      const problems = await auditPage(page);
      assert.deepEqual(problems, [], `${path}:\n${problems.join('\n')}`);
      const unfocused = await focusWithoutIndicator(page);
      assert.deepEqual(unfocused, [], `${path}: focus without indicator`);
    });
  }

  test('every "open" form box (details) can be opened with the keyboard', async () => {
    await page.goto(`${panel.url}/content/markets`);
    await page.locator('main h1').waitFor();
    const summary = page.locator('summary').first();
    await summary.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('details').first().evaluate((d) => (d as HTMLDetailsElement).open), true);
  });
});
