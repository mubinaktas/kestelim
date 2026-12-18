/**
 * End-to-end: lost & found moderation (K-143) as CONTENT_EDITOR against the fake API. All data is `[ÖRNEK]`.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { lostFoundPost } from './fake-lost-found.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

describe('lost & found moderation', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'CONTENT_EDITOR', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    api.lostFound.posts.push(
      lostFoundPost({ id: 'lf-1', title: '[ÖRNEK] Siyah cüzdan', moderationReasons: ['PERSONAL_DATA'], contactPhone: '+905320000012' }),
      lostFoundPost({ id: 'lf-2', title: '[ÖRNEK] Gri kedi', kind: 'FOUND', category: 'PET', moderationReasons: ['PROFANITY'] }),
      lostFoundPost({ id: 'lf-3', title: '[ÖRNEK] Anahtarlık', category: 'KEYS', status: 'PUBLISHED', publishedAt: new Date().toISOString(), openReportCount: 2, reports: [{ reason: 'SCAM', note: '[ÖRNEK] para istiyor', createdAt: new Date().toISOString(), reviewedAt: null }, { reason: 'SPAM', note: null, createdAt: new Date().toISOString(), reviewedAt: null }] }),
      lostFoundPost({ id: 'lf-4', title: '[ÖRNEK] Mavi çanta', category: 'BAG', status: 'PUBLISHED', publishedAt: new Date().toISOString() }),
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

  const card = (title: string) => page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title }) });
  const open = async (query = '') => {
    await page.goto(`${panel.url}/content/lost-found${query}`);
    await page.getByRole('heading', { name: 'Kayıp ve bulunan ilanları', level: 1 }).waitFor();
  };

  test('menu entry opens the review queue with the reasons and a masked phone', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Kayıp ve bulunan ilanları' }).click();
    await page.getByRole('heading', { name: 'Kayıp ve bulunan ilanları', level: 1 }).waitFor();
    const c = card('[ÖRNEK] Siyah cüzdan');
    await c.getByText('Metinde kişisel veri olabilir').waitFor();
    await c.getByText('••••••••••12').waitFor();
    assert.equal(await c.getByText('+905320000012').count(), 0);
    await c.getByRole('button', { name: 'Telefonu göster' }).click();
    await c.getByText('+905320000012').waitFor();
    assert.equal(await card('[ÖRNEK] Anahtarlık').count(), 0, 'published posts are not in the queue');
  });

  test('kind filter narrows the queue', async () => {
    await open('?view=queue&kind=FOUND');
    await card('[ÖRNEK] Gri kedi').waitFor();
    assert.equal(await card('[ÖRNEK] Siyah cüzdan').count(), 0);
  });

  test('approve publishes the post', async () => {
    await open();
    const c = card('[ÖRNEK] Siyah cüzdan');
    await c.getByRole('button', { name: 'Onayla ve yayınla' }).click();
    await c.getByRole('button', { name: 'Evet, devam et' }).click();
    await card('[ÖRNEK] Siyah cüzdan').waitFor({ state: 'detached' });
    assert.equal(api.lostFound.posts.find((p) => p.id === 'lf-1')!.status, 'PUBLISHED');
    assert.equal(api.audit[0]!.action, 'LOST_FOUND_APPROVED');
  });

  test('reject needs a reason, which is sent to the poster', async () => {
    await open();
    const c = card('[ÖRNEK] Gri kedi');
    await c.getByRole('button', { name: 'Reddet' }).click();
    await c.getByRole('button', { name: 'Reddi gönder' }).click();
    await c.getByText('Ret nedenini yazın').waitFor();
    await c.getByLabel('Ret nedeni').fill('[ÖRNEK] İlan metninde uygunsuz ifade var.');
    await c.getByRole('button', { name: 'Reddi gönder' }).click();
    await c.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Onay bekleyen ilan yok.').waitFor();
    const row = api.lostFound.posts.find((p) => p.id === 'lf-2')!;
    assert.equal(row.status, 'REJECTED');
    assert.equal(row.rejectionReason, '[ÖRNEK] İlan metninde uygunsuz ifade var.');
    await open('?view=rejected');
    await page.getByText('Ret nedeni: [ÖRNEK] İlan metninde uygunsuz ifade var.').waitFor();
  });

  test('reported tab: dismissing reports keeps the post published', async () => {
    await open('?view=reported');
    const c = card('[ÖRNEK] Anahtarlık');
    await c.getByText('Bakılmamış vatandaş bildirimleri (2)').waitFor();
    await c.getByText('Dolandırıcılık şüphesi').waitFor();
    assert.equal(await card('[ÖRNEK] Mavi çanta').count(), 0);
    await c.getByRole('button', { name: 'Bildirimler yersiz, ilan kalsın' }).click();
    await c.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Bakılmamış bildirimi olan ilan yok.').waitFor();
    const row = api.lostFound.posts.find((p) => p.id === 'lf-3')!;
    assert.equal(row.status, 'PUBLISHED');
    assert.equal(row.openReportCount, 0);
  });

  test('remove closes a published post with an internal note', async () => {
    await open('?view=published');
    const c = card('[ÖRNEK] Mavi çanta');
    await c.getByRole('button', { name: 'Yayından kaldır' }).click();
    await c.getByLabel('İç not (isteğe bağlı)').fill('[ÖRNEK] mükerrer ilan');
    await c.getByRole('button', { name: 'Kaldır', exact: true }).click();
    await c.getByRole('button', { name: 'Evet, devam et' }).click();
    await card('[ÖRNEK] Mavi çanta').waitFor({ state: 'detached' });
    const row = api.lostFound.posts.find((p) => p.id === 'lf-4')!;
    assert.equal(row.status, 'CLOSED');
    assert.deepEqual(api.audit[0]!.diff, { note: '[ÖRNEK] mükerrer ilan' });
    await open('?view=closed');
    await card('[ÖRNEK] Mavi çanta').getByText('Kapanma nedeni: Görevli kaldırdı').waitFor();
  });

  test('a decision taken elsewhere shows a clear conflict message', async () => {
    api.lostFound.posts.push(lostFoundPost({ id: 'lf-5', title: '[ÖRNEK] Kimlik kartı', category: 'DOCUMENT' }));
    await open();
    const c = card('[ÖRNEK] Kimlik kartı');
    await c.waitFor();
    api.lostFound.posts.find((p) => p.id === 'lf-5')!.status = 'PUBLISHED';
    await c.getByRole('button', { name: 'Onayla ve yayınla' }).click();
    await c.getByRole('button', { name: 'Evet, devam et' }).click();
    await c.getByText('Bu ilan artık onay beklemiyor').waitFor();
  });
});
