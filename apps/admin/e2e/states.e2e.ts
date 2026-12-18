/**
 * End-to-end state sweep: every panel screen, as ADMIN (sees every module), in four situations against the fake API.
 *  - empty: no data at all → the screen still has its heading, no error box, and list screens say "nothing here" out loud;
 *  - error: every API read answers 500 → a Turkish error/warning box (role=alert), heading and menu stay, no crash page;
 *  - drop: the API connection is cut → same, never a raw error code on screen;
 *  - not found: unknown record ids → the right "not found" text with a way back.
 * A failed supporting list (units, services, categories, templates) must never look like an empty one (PartialDataNotice).
 * `[ÖRNEK]` data only.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { MENU } from '../src/lib/nav/menu.ts';
import { tr } from '../src/messages/tr.ts';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const EXTRA = ['/appointments/manage', '/appointments/phone', '/complaints/new', '/complaints/reports', '/complaints/templates', '/library/resources', '/library/rules', '/staff/new'];
const PAGES = [...MENU.map((m) => m.href), ...EXTRA];
/** Screens that are forms or summaries rather than lists: no "nothing here" line expected when empty. */
const NOT_A_LIST = new Set(['/', '/reports', '/staff', '/account', '/complaints/new', '/complaints/reports', '/complaints/templates', '/staff/new']);
/** Screens that read nothing from the API beyond the session (always available). */
const NO_READS = new Set(['/account']);
const EVERYTHING_BUT_SESSION = /^(?!admin\/auth\/)/;

type Snapshot = { h1: string[]; alerts: string[]; statuses: string[]; nav: boolean };

async function snapshot(page: Page, path: string): Promise<Snapshot> {
  await page.goto(path);
  await page.locator('main h1').first().waitFor();
  return page.evaluate(() => ({
    h1: [...document.querySelectorAll('main h1')].map((h) => h.textContent?.trim() ?? ''),
    alerts: [...document.querySelectorAll('main [role=alert]')].map((a) => a.textContent?.trim() ?? '').filter(Boolean),
    statuses: [...document.querySelectorAll('main [role=status]')].map((a) => a.textContent?.trim() ?? '').filter(Boolean),
    nav: !!document.querySelector('nav[aria-label="Ana menü"]'),
  }));
}

/** A raw API code or HTTP status leaking to the screen (`INTERNAL_ERROR`, `HTTP_500`, `API_UNREACHABLE`). */
const RAW_CODE = /\b(?:[A-Z]{2,}_[A-Z_]{2,}|HTTP_\d{3})\b/;

describe('screen states', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'ADMIN', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 }, baseURL: panel.url });
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  for (const path of PAGES) {
    test(`empty ${path}: heading, no error box, says when there is nothing`, async () => {
      api.failGets = null;
      const s = await snapshot(page, path);
      assert.equal(s.h1.length, 1, `${path}: one heading, got ${JSON.stringify(s.h1)}`);
      assert.notEqual(s.h1[0], tr.states.errorTitle, `${path}: crash page`);
      assert.deepEqual(s.alerts, [], `${path}: unexpected alert`);
      if (!NOT_A_LIST.has(path)) assert.ok(s.statuses.length > 0, `${path}: no "nothing here" message`);
    });
  }

  for (const mode of ['error', 'drop'] as const) {
    for (const path of PAGES.filter((p) => !NO_READS.has(p))) {
      test(`${mode} ${path}: Turkish error box, heading and menu stay`, async () => {
        api.failGets = { match: EVERYTHING_BUT_SESSION, mode };
        try {
          const s = await snapshot(page, path);
          assert.equal(s.h1.length, 1, `${path}: one heading, got ${JSON.stringify(s.h1)}`);
          assert.notEqual(s.h1[0], tr.states.errorTitle, `${path}: crash page instead of an in-page error`);
          assert.ok(s.nav, `${path}: menu missing`);
          assert.ok(s.alerts.length > 0, `${path}: failure is silent (no role=alert)`);
          for (const a of s.alerts) assert.doesNotMatch(a, RAW_CODE, `${path}: raw code on screen: ${a}`);
          // A failed read must not be reported as "there is nothing" / "not found".
          for (const st of s.statuses) assert.ok(!st.includes(tr.appointments.noUnits), `${path}: says "no units" after a failed read`);
          for (const a of s.alerts) assert.ok(!a.includes(tr.appointments.manage.serviceNotFound), `${path}: says "not found" after a failed read`);
          if (mode === 'drop' && s.alerts.some((a) => a.includes(tr.errors.generic))) assert.fail(`${path}: connection loss shown as a generic error`);
        } finally {
          api.failGets = null;
        }
      });
    }
  }

  test('error on a record screen: "not found" only for 404, the real error otherwise', async () => {
    api.failGets = { match: EVERYTHING_BUT_SESSION, mode: 'error' };
    try {
      for (const path of ['/staff/x-1', '/complaints/x-1', '/appointments/manage/services/x-1']) {
        const s = await snapshot(page, path);
        assert.equal(s.h1.length, 1, path);
        assert.ok(s.alerts.some((a) => a.includes(tr.errors.generic)), `${path}: ${JSON.stringify(s.alerts)}`);
      }
    } finally {
      api.failGets = null;
    }
  });

  test('unknown records and pages: "not found" with a way back', async () => {
    const staff = await snapshot(page, '/staff/nobody');
    assert.deepEqual(staff.h1, [tr.states.notFoundTitle]);
    assert.ok(await page.getByRole('link', { name: tr.states.home }).isVisible());

    const complaint = await snapshot(page, '/complaints/KST-0000-000000');
    assert.ok(complaint.alerts.some((a) => a.includes(tr.complaints.detail.notFound)), JSON.stringify(complaint.alerts));
    assert.ok(await page.getByRole('main').getByRole('link', { name: tr.complaints.detail.back }).isVisible());

    const service = await snapshot(page, '/appointments/manage/services/nothing');
    assert.ok(service.alerts.some((a) => a.includes(tr.appointments.manage.serviceNotFound)), JSON.stringify(service.alerts));
    assert.ok(await page.getByRole('link', { name: tr.appointments.manage.backToServices }).isVisible());

    const nowhere = await snapshot(page, '/no-such-screen');
    assert.deepEqual(nowhere.h1, [tr.states.notFoundTitle]);
  });

  test('a failed supporting list is announced, the main list still works', async () => {
    api.staff.units = [{ id: 'u-1', name: '[ÖRNEK] Zabıta Müdürlüğü' }];
    api.failGets = { match: /^admin\/units\/[^/]+\/services$/, mode: 'error' };
    try {
      const desk = await snapshot(page, '/appointments');
      assert.ok(desk.alerts.some((a) => a.includes(tr.states.partialTitle)), `desk: ${JSON.stringify(desk.alerts)}`);
      const manage = await snapshot(page, '/appointments/manage');
      assert.ok(manage.alerts.some((a) => a.includes(tr.states.partialTitle)), `manage: ${JSON.stringify(manage.alerts)}`);

      api.failGets = { match: /^complaint-categories$/, mode: 'error' };
      const inbox = await snapshot(page, '/complaints');
      assert.ok(inbox.alerts.some((a) => a.includes(tr.states.partialTitle)), `inbox: ${JSON.stringify(inbox.alerts)}`);
      assert.ok(inbox.statuses.some((st) => st.includes(tr.complaints.empty)), 'inbox list should still render its empty state');
    } finally {
      api.failGets = null;
      api.staff.units = [];
    }
  });

  test('the in-page error clears once the API is back (reload)', async () => {
    api.failGets = { match: EVERYTHING_BUT_SESSION, mode: 'error' };
    const broken = await snapshot(page, '/content/contacts');
    assert.ok(broken.alerts.length > 0);
    api.failGets = null;
    const fixed = await snapshot(page, '/content/contacts');
    assert.deepEqual(fixed.alerts, []);
  });
});
