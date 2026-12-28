/**
 * End-to-end: "Uygulama içeriği" (K-276) as CONTENT_EDITOR against the fake API, filled with what the app really carries.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { APP_SECTIONS, SITE_PAGES } from '../src/lib/content/app-content.ts';
import { tr } from '../src/messages/tr.ts';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');
const TODAY = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const SEED = JSON.parse(readFileSync(join(import.meta.dirname, '../../api/prisma/seed/app-content.json'), 'utf8'));
const t = tr.content.app;

describe('app content', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'CONTENT_EDITOR', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    const none = { imageUrl: null, phone: null, links: null, keywords: null, place: null, startsOn: null, endsOn: null, active: true, source: '[ÖRNEK] uygulama', sourceCheckedOn: '2026-12-28' };
    api.appContent.items = SEED.map((e: object, i: number) => ({ ...none, ...e, id: `ac-${i}`, sortOrder: (i + 1) * 10 }));
    panel = await startPanel(api.url);
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    // Pictures are on other sites; the test must not ask for them.
    await page.route((u) => !u.href.startsWith(panel.url), (r) => r.abort());
    await login(page, panel.url, api);
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  const open = async (section: string, q = '') => {
    await page.goto(`${panel.url}/content/app?section=${section}${q}`);
    await page.getByRole('heading', { name: t.title, level: 1 }).waitFor();
  };

  test('the menu leads to it; every section of the app opens with its entries', async () => {
    await page.getByRole('navigation', { name: tr.nav.label }).first().getByRole('link', { name: tr.nav.items.appContent }).click();
    await page.getByRole('heading', { name: t.title, level: 1 }).waitFor();
    for (const s of APP_SECTIONS) {
      await open(s);
      const n = SEED.filter((e: { section: string }) => e.section === s).length;
      const tab = page.getByRole('navigation', { name: t.sectionsLabel }).locator('[aria-current=page]').filter({ visible: true });
      assert.equal(await tab.innerText().then((x) => x.replace(/\s+/g, ' ')), `${t.sections[s]} ${n || t.fromSite}`);
      assert.equal(await page.locator('main li h2').count(), Math.min(n, 30), s);
      if (SITE_PAGES[s]) assert.equal(await page.getByRole('link', { name: t.openSite }).getAttribute('href'), SITE_PAGES[s]);
    }
  });

  test('an answer of Kestelim’e Sor is found, corrected and hidden', async () => {
    await open('ASK', '&q=kahvehane');
    const card = page.locator('main li', { has: page.getByRole('heading', { name: 'Kafe veya kahvehane açmanın şartları neler?' }) });
    await card.getByRole('button', { name: tr.content.common.edit }).click();
    const box = card.getByLabel(t.answer);
    await box.fill('');
    await card.getByRole('button', { name: t.save }).click();
    await card.getByText(t.problems.BODY).waitFor();
    await box.fill('[ÖRNEK] Yeni yanıt');
    await card.getByRole('button', { name: t.save }).click();
    await card.getByText('[ÖRNEK] Yeni yanıt').waitFor();
    const row = api.appContent.items.find((i) => i.key === 'ask:kafe-kahvehane-ve-eglence-yeri')!;
    assert.equal(row.body, '[ÖRNEK] Yeni yanıt');
    assert.ok(row.links?.includes('tel:') && row.keywords, 'the rest stays');
    await card.getByRole('button', { name: t.hide }).click();
    await card.getByRole('button', { name: tr.staff.actions.confirm }).click();
    await card.getByText(t.hidden).waitFor();
    assert.equal(row.active, false);
  });

  test('a new entry needs a name, a text, good links and a source; then it can be deleted', async () => {
    await open('HALL');
    await page.getByText(t.add.replace('{section}', t.sections.HALL)).click();
    const save = page.getByRole('button', { name: t.save });
    await save.click();
    await page.getByText(t.problems.TITLE).waitFor();
    await page.locator('#app-new-title').fill('[ÖRNEK] Salon');
    await page.locator('#app-new-body').fill('[ÖRNEK] 200 kişilik');
    await page.locator('#app-new-links').fill('Site');
    await save.click();
    await page.getByText(t.problems.LINKS).waitFor();
    await page.locator('#app-new-links').fill('Site | https://www.kestel.bel.tr/');
    await save.click();
    await page.getByText('Bilginin kaynağını yazın').waitFor();
    await page.locator('#app-new-source').fill('[ÖRNEK] müdürlük yazısı');
    await page.locator('#app-new-checked').fill(TODAY);
    await save.click();
    await page.getByRole('heading', { name: '[ÖRNEK] Salon' }).waitFor();
    assert.equal(api.appContent.items.at(-1)?.section, 'HALL');
    const card = page.locator('main li', { has: page.getByRole('heading', { name: '[ÖRNEK] Salon' }) });
    await card.getByRole('button', { name: tr.content.common.delete }).click();
    await card.getByRole('button', { name: tr.staff.actions.confirm }).click();
    await page.getByText(t.emptySite).waitFor();
    const actions = new Set(api.audit.map((r) => r.action));
    for (const a of ['APP_CONTENT_CREATED', 'APP_CONTENT_UPDATED', 'APP_CONTENT_DELETED']) assert.ok(actions.has(a), a);
  });

  test('on a phone the sections are folded away and the list comes first', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open('SIGHT');
    const nav = page.getByRole('navigation', { name: t.sectionsLabel });
    assert.equal(await nav.getByRole('link').count(), 0);
    assert.ok((await page.locator('main li h2').first().boundingBox())!.y < 844);
    await nav.locator('summary').click();
    await nav.getByRole('link', { name: t.sections.TOUR }).click();
    await page.locator('main li h2').first().waitFor();
    await page.waitForURL(/section=TOUR/);
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  test('unit staff cannot open it', async () => {
    api.staff.role = 'STAFF';
    await page.goto(`${panel.url}/content/app`);
    await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    api.staff.role = 'CONTENT_EDITOR';
  });
});
