/** End-to-end: what the browser is told about the panel's pages (K-277), and that an injected script does not run. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { MENU } from '../src/lib/nav/menu.ts';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

describe('browser-side protection', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;
  const refused: string[] = [];

  before(async () => {
    api = await startFakeApi({ role: 'SUPER_ADMIN', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage();
    page.on('console', (m) => {
      if (/Content Security Policy/i.test(m.text())) refused.push(m.text());
    });
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('every screen has its headers and works within its own policy', async () => {
    const nonces = new Set<string>();
    for (const path of [...MENU.map((m) => m.href), '/complaints/map']) {
      const h = (await page.goto(panel.url + path))!.headers();
      nonces.add(/'nonce-([^']+)'/.exec(h['content-security-policy'] ?? '')?.[1] ?? '');
      assert.match(h['strict-transport-security'], /max-age=\d{8}/, path);
      assert.equal(h['x-frame-options'], 'DENY');
      assert.equal(h['referrer-policy'], 'same-origin');
      assert.equal(h['cache-control'], 'no-store', path);
      await page.locator('main h1').first().waitFor();
    }
    assert.equal(nonces.size, MENU.length + 1, 'a new nonce for every answer');
    assert.deepEqual(refused, []);
  });

  test('a script written into the page does not run', async () => {
    await page.evaluate(() => {
      const box = document.createElement('div');
      box.innerHTML = '<img src="data:," onerror="window.hit = 1">';
      document.body.append(box);
    });
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => (window as unknown as { hit?: number }).hit), undefined);
    assert.ok(refused.length > 0, 'the browser reports that it refused');
  });
});
