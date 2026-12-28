/**
 * End-to-end: complaint inbox and case handling (K-076) against the fake API. A unit STAFF member filters the
 * inbox, opens a case, changes status (message required for "resolved"), replies with a template and adds an
 * internal note; a UNIT_MANAGER clears the moderation queue, raises priority and merges a duplicate.
 * All data `[ÖRNEK]`.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import type { Browser, Page } from 'playwright';
import { startFakeApi, type FakeApi } from './fake-api.ts';
import { login, TEST_SECRET } from './helpers.ts';
import { startPanel } from './panel.ts';
import { tr } from '../src/messages/tr.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright') as typeof import('playwright');

const CAT_ROAD = '0190a1b2-c3d4-7e5f-8a9b-000000000001';
const CAT_LIGHT = '0190a1b2-c3d4-7e5f-8a9b-000000000002';
const H = 3_600_000;

function seed(api: FakeApi) {
  api.categories.push({ id: CAT_ROAD, name: '[ÖRNEK] Yol ve kaldırım' }, { id: CAT_LIGHT, name: '[ÖRNEK] Aydınlatma' });
  api.replyTemplates.push({ id: 'tpl-1', title: '[ÖRNEK] Ekip yönlendirildi', body: '[ÖRNEK] Ekibimiz yönlendirildi, teşekkür ederiz.', unitId: null, categoryId: null, active: true });
  const now = Date.now();
  const make = (n: number, o: Record<string, unknown>) => ({
    id: `c-${n}`,
    trackingNo: `KST-2026-${String(n).padStart(6, '0')}`,
    kind: 'COMPLAINT',
    channel: 'APP',
    contactName: null,
    contactPhone: null,
    categoryId: CAT_ROAD,
    categoryName: '[ÖRNEK] Yol ve kaldırım',
    title: `[ÖRNEK] Bildirim ${n}`,
    description: '[ÖRNEK] Açıklama',
    status: 'RECEIVED',
    priority: 'NORMAL',
    unitId: 'u-fen',
    unitName: '[ÖRNEK] Fen İşleri',
    assigneeId: null,
    neighborhoodId: null,
    lat: null,
    lng: null,
    addressText: null,
    moderationStatus: 'CLEAN',
    moderationReasons: [],
    slaDueAt: new Date(now + 48 * H).toISOString(),
    escalationLevel: 0,
    reopenCount: 0,
    supportCount: 0,
    resolvedAt: null,
    closedAt: null,
    satisfactionScore: null,
    satisfactionNote: null,
    duplicateOfId: null,
    createdAt: new Date(now - n * H).toISOString(),
    timeline: [{ id: `ev-0-c-${n}`, type: 'CREATED', actorId: null, visibleToCitizen: true, payload: { author: 'CITIZEN' }, createdAt: new Date(now - n * H).toISOString() }],
    ...o,
  });
  api.complaints.push(
    make(1, { title: '[ÖRNEK] Kaldırımda çukur', slaDueAt: new Date(now - 5 * H).toISOString(), status: 'IN_PROGRESS' }),
    make(2, { title: '[ÖRNEK] Sokak lambası yanmıyor', categoryId: CAT_LIGHT, categoryName: '[ÖRNEK] Aydınlatma' }),
    make(3, { title: '[ÖRNEK] Kaldırımda çukur (aynı yer)' }),
    make(4, { title: '[ÖRNEK] Hakaret içeren metin', moderationStatus: 'FLAGGED', moderationReasons: ['PROFANITY'] }),
    make(5, { title: '[ÖRNEK] Başka birimin işi', unitId: 'u-zabita', unitName: '[ÖRNEK] Zabıta' }),
  );
}

async function setUp(role: string) {
  const api = await startFakeApi({
    role,
    unitIds: ['u-fen'],
    units: [
      { id: 'u-fen', name: '[ÖRNEK] Fen İşleri' },
      { id: 'u-zabita', name: '[ÖRNEK] Zabıta' },
    ],
    totpSecret: TEST_SECRET,
    totpEnabled: true,
    mustChangePassword: false,
  });
  seed(api);
  const panel = await startPanel(api.url);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await login(page, panel.url, api);
  return { api, panel, browser, page };
}

describe('complaints as unit staff', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setUp('STAFF'));
  });
  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('inbox: own unit only, no moderation tabs, SLA shown in words', async () => {
    await page.getByRole('navigation', { name: 'Ana menü' }).first().getByRole('link', { name: 'Şikayet ve talepler' }).click();
    await page.waitForURL(/\/complaints$/);
    await page.getByText('3 kayıt').waitFor();
    assert.equal(await page.getByText('[ÖRNEK] Başka birimin işi').count(), 0);
    assert.equal(await page.getByText('[ÖRNEK] Hakaret içeren metin').count(), 0);
    assert.equal(await page.getByRole('link', { name: 'Moderasyon kuyruğu' }).count(), 0);
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Kaldırımda çukur' }).first().getByText(/Süre \d+ sa aşıldı/).waitFor();
  });

  test('filters go into the address bar', async () => {
    await page.getByLabel('Kategori').selectOption({ label: '[ÖRNEK] Aydınlatma' });
    await page.getByRole('button', { name: 'Uygula' }).click();
    await page.waitForURL(new RegExp(`category=${CAT_LIGHT}`));
    await page.getByText('1 kayıt').waitFor();
    await page.getByRole('link', { name: 'Süzgeci temizle' }).click();
    await page.waitForURL(/\/complaints$/);
    await page.getByText('3 kayıt').waitFor();
    await page.getByLabel('Takip no ya da başlıkta ara').fill('çukur');
    await page.getByLabel('Yalnızca süresi aşılanlar').check();
    await page.getByRole('button', { name: 'Uygula' }).click();
    await page.waitForURL(/sla=1/);
    await page.getByText('2 kayıt').waitFor(); // fake ignores the SLA flag; the URL carries it
  });

  test('case: resolving needs a message; template fills it; internal note stays internal', async () => {
    await page.getByRole('link', { name: '[ÖRNEK] Kaldırımda çukur', exact: true }).click();
    await page.waitForURL(/\/complaints\/c-1\?back=/);
    await page.getByText('Kişisel veri: yalnızca bu bildirim için kullanın', { exact: false }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Moderasyon' }).count(), 0);
    assert.equal(await page.getByRole('heading', { name: 'Öncelik' }).count(), 0, 'priority is for managers');

    await page.getByLabel('Yeni durum').selectOption({ label: 'Çözüldü' });
    await page.getByRole('button', { name: 'Durumu kaydet' }).click();
    await page.getByRole('alert').filter({ hasText: 'Çözüldü ve reddedildi için vatandaşa açıklama zorunlu.' }).waitFor();
    assert.equal(api.complaints[0].status, 'IN_PROGRESS');

    await page.locator('#st-tpl').selectOption({ label: '[ÖRNEK] Ekip yönlendirildi' });
    assert.equal(await page.getByLabel('Vatandaşa açıklama').inputValue(), '[ÖRNEK] Ekibimiz yönlendirildi, teşekkür ederiz.');
    await page.getByRole('button', { name: 'Durumu kaydet' }).click();
    await page.getByText('Durum: Çalışılıyor → Çözüldü').waitFor();
    assert.equal(api.complaints[0].status, 'RESOLVED');

    await page.locator('#act-note-text').fill('[ÖRNEK] Asfalt ekibiyle konuşuldu');
    await page.getByRole('button', { name: 'Notu ekle' }).click();
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Asfalt ekibiyle konuşuldu' }).getByText('İç kayıt (vatandaş görmez)').waitFor();

    await page.getByRole('button', { name: 'Bana ata' }).click();
    await page.getByText('Sorumlu personel').locator('xpath=following-sibling::dd[1]').filter({ hasText: 'Siz' }).waitFor();
    assert.equal(api.complaints[0].assigneeId, api.staff.id);
  });

  test('sent from the app without an account: name and number unverified, photo and film shown (K-279)', async () => {
    const at = new Date().toISOString();
    const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    const file = (id: string, mime: string, url: string) => ({ id, kind: 'CITIZEN', mime, url, thumbUrl: null, scanStatus: 'CLEAN', createdAt: at });
    api.complaints.push({
      ...api.complaints[0], id: 'c-279', trackingNo: 'KST-2026-000279', title: '[ÖRNEK] Uygulamadan gelen', contactName: '[ÖRNEK] Vatandaş', contactPhone: '+905550000000', guest: true,
      photos: [file('f1', 'image/jpeg', pixel), file('f2', 'video/mp4', 'data:video/mp4;base64,AAAA')], timeline: [],
    });
    await page.goto(`${panel.url}/complaints/c-279`);
    await page.getByText(tr.complaints.detail.guestNote).waitFor();
    assert.equal(await page.locator('main video[controls]').count(), 1);
    assert.equal(await page.locator('main a img').count(), 1);
    await page.goto(`${panel.url}/complaints/c-1`);
    await page.locator('main h1').waitFor();
    assert.equal(await page.getByText(tr.complaints.detail.guestNote).count(), 0);
  });

  test('staff photos: wrong type caught on the panel, images go up as multipart', async () => {
    await page.goto(`${panel.url}/complaints/c-2`);
    await page.getByRole('button', { name: 'Yükle' }).click();
    await page.getByText('En az bir fotoğraf seçin.').waitFor();
    await page.getByLabel('Fotoğraflar').setInputFiles({ name: 'not.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
    await page.getByRole('button', { name: 'Yükle' }).click();
    await page.getByText('Yalnızca fotoğraf (JPEG, PNG, WebP, HEIC) yüklenebilir.').waitFor();
    await page.getByLabel('Çözüm sonrası').check();
    await page.getByLabel('Fotoğraflar').setInputFiles([
      { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff]) },
      { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50]) },
    ]);
    await page.getByRole('button', { name: 'Yükle' }).click();
    await page.getByText('Fotoğraf eklendi').waitFor();
    const ev = api.complaints[1].timeline.at(-1) as { payload: { kind: string; count: number } };
    assert.deepEqual(ev.payload, { author: 'MUNICIPALITY', kind: 'AFTER', count: 2 });
  });

  test('on-behalf entry: redirect category explained, one record per attempt', async () => {
    api.categories.push({ id: 'cat-elec', name: '[ÖRNEK] Elektrik arızası', acceptsSubmissions: false, redirect: { agency: '[ÖRNEK] UEDAŞ', phone: '186', note: null } } as never);
    await page.goto(`${panel.url}/complaints`);
    await page.getByRole('link', { name: 'Vatandaş adına kayıt' }).click();
    await page.waitForURL(/\/complaints\/new/);
    await page.getByLabel('Kategori').selectOption({ label: '[ÖRNEK] Elektrik arızası' });
    await page.getByText('Bu konu [ÖRNEK] UEDAŞ sorumluluğunda. Vatandaşı yönlendirin: 186').waitFor();
    await page.getByLabel('Kategori').selectOption({ label: '[ÖRNEK] Yol ve kaldırım' });
    await page.getByLabel('Kısa başlık').fill('[ÖRNEK] Rögar kapağı açık');
    await page.getByLabel('Açıklama').fill('[ÖRNEK] Okul önündeki rögar kapağı açık duruyor.');
    await page.getByRole('button', { name: 'Kaydı oluştur' }).click();
    await page.getByText('Geri dönüş için ad ya da telefon yazın.').waitFor();
    await page.getByLabel('Geri dönüş telefonu').fill('0555 111 22 33');
    await page.getByRole('button', { name: 'Kaydı oluştur' }).dblclick();
    await page.getByText('Kayıt oluşturuldu. Vatandaşa takip numarasını okuyun:').waitFor();
    const created = api.complaints.filter((c) => c.channel === 'PHONE');
    assert.equal(created.length, 1, 'double click must not create two');
    await page.getByText(created[0].trackingNo).waitFor();
  });

  test('report: default last 30 days, CSV link carries the range; templates page is for managers', async () => {
    await page.goto(`${panel.url}/complaints/reports`);
    await page.getByText('2 gün 5 sa').waitFor();
    await page.getByText('%50').waitFor();
    const href = await page.getByRole('link', { name: 'CSV olarak indir (Excel)' }).getAttribute('href');
    assert.match(href ?? '', /^\/bff\/api\/admin\/complaint-reports\/export\.csv\?from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/);
    const csv = await page.request.get(`${panel.url}${href}`);
    assert.equal(csv.status(), 200);
    assert.match(await csv.text(), /KST-2026-000001/);
    assert.equal(await page.getByRole('link', { name: 'Yanıt şablonları' }).count(), 0);
    await page.goto(`${panel.url}/complaints/templates`);
    await page.getByText('Bu sayfa için yetkiniz yok').waitFor();
  });

  test('a record of another unit is not found', async () => {
    await page.goto(`${panel.url}/complaints/c-5`);
    await page.getByText('Kayıt bulunamadı ya da yetkiniz dışında.').waitFor();
  });
});

describe('complaints as unit manager', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setUp('UNIT_MANAGER'));
  });
  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('moderation queue: approve moves it to the inbox', async () => {
    await page.goto(`${panel.url}/complaints`);
    await page.getByRole('link', { name: 'Moderasyon kuyruğu' }).click();
    await page.waitForURL(/moderation=FLAGGED/);
    await page.getByRole('link', { name: '[ÖRNEK] Hakaret içeren metin' }).click();
    await page.getByText('PROFANITY').waitFor();
    await page.getByRole('button', { name: 'Onayla' }).click();
    await page.getByRole('heading', { name: 'Moderasyon' }).waitFor({ state: 'detached' });
    assert.equal(api.complaints[3].moderationStatus, 'APPROVED');
  });

  test('priority and merge of a duplicate by tracking number', async () => {
    await page.goto(`${panel.url}/complaints/c-3`);
    await page.locator('#pr-value').selectOption({ label: 'Yüksek' });
    await page.getByRole('button', { name: 'Önceliği kaydet' }).click();
    await page.getByText('Öncelik: Yüksek').waitFor();

    await page.getByLabel('Açık kalacak kaydın takip no’su').fill('kst-2026-3');
    await page.getByRole('button', { name: 'Kaydı bul' }).click();
    await page.getByText('Aynı kayıt seçilemez.').waitFor();
    await page.getByLabel('Açık kalacak kaydın takip no’su').fill('kst 2026 2');
    await page.getByRole('button', { name: 'Kaydı bul' }).click();
    await page.getByText('KST-2026-000002 ile birleştirilip kapatılsın mı?', { exact: false }).waitFor();
    assert.equal(api.complaints[2].status, 'RECEIVED', 'nothing before confirming');
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Başka bir kayıtla birleştirildi.').waitFor();
    assert.equal(api.complaints[2].duplicateOfId, 'c-2');
    assert.equal(api.complaints[2].status, 'CLOSED');
    assert.equal(await page.getByRole('heading', { name: 'Durumu değiştir' }).count(), 0);
  });

  test('reply templates: add for own unit, shared ones read-only, archive asks first', async () => {
    await page.goto(`${panel.url}/complaints`);
    await page.getByRole('link', { name: 'Yanıt şablonları' }).click();
    await page.waitForURL(/\/complaints\/templates/);
    const shared = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Ekip yönlendirildi' });
    await shared.getByText('Tüm birimler (ortak)').waitFor();
    assert.equal(await shared.getByRole('button').count(), 0);
    const form = page.getByRole('form', { name: 'Yeni şablon' });
    assert.deepEqual(await form.getByLabel('Birim').locator('option').allTextContents(), ['[ÖRNEK] Fen İşleri']);
    await form.getByLabel('Şablon adı').fill('[ÖRNEK] Asfalt programı');
    await form.getByLabel('Metin').fill('[ÖRNEK] Asfalt programına alındı.');
    await form.getByRole('button', { name: 'Şablonu ekle' }).click();
    const row = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Asfalt programı' });
    await row.getByText('[ÖRNEK] Fen İşleri · Tüm kategoriler').waitFor();
    assert.equal(api.replyTemplates.at(-1)?.unitId, 'u-fen');
    await row.getByRole('button', { name: 'Arşivle' }).click();
    await row.getByRole('button', { name: 'Evet, devam et' }).click();
    await row.waitFor({ state: 'detached' });
    assert.equal(api.replyTemplates.at(-1)?.active, false);
  });
});

describe('complaint map', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setUp('STAFF'));
    // Two in the middle of the town, side by side; one filed only with its neighbourhood; one without a place.
    Object.assign(api.complaints[0], { lat: 40.198, lng: 29.2125 });
    Object.assign(api.complaints[1], { lat: 40.1981, lng: 29.2126, status: 'RESOLVED' });
    api.neighborhoods.push({ id: 'n-aksu', name: 'Aksu' });
    Object.assign(api.complaints[2], { neighborhoodId: 'n-aksu' });
  });
  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('counts, filters, views, a click on the map and the way to a complaint', async () => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${panel.url}/complaints`);
    await page.getByRole('link', { name: tr.complaints.links.map }).click();
    await page.locator('canvas[data-ready]').waitFor();
    // Own unit only, without the flagged one.
    await page.getByRole('heading', { name: 'Kayıtlar (3)' }).waitFor();
    await page.getByText('3 kayıttan 1 tanesinde yer işaretlenmemiş', { exact: false }).waitFor();
    assert.equal(await page.getByText('[ÖRNEK] Başka birimin işi').count(), 0);

    const rank = page.getByRole('region', { name: tr.complaints.map.rankTitle });
    await rank.getByRole('button', { name: 'Aksu' }).click();
    await page.getByRole('heading', { name: 'Kayıtlar (1)' }).waitFor();
    await page.getByRole('button', { name: tr.complaints.map.clear }).click();
    await page.getByLabel(tr.complaints.map.state, { exact: true }).selectOption('done');
    await page.getByRole('heading', { name: 'Kayıtlar (1)' }).waitFor();
    await page.getByRole('button', { name: tr.complaints.map.clear }).click();

    for (const m of ['heat', 'hoods', 'points'] as const) {
      const button = page.getByRole('button', { name: tr.complaints.map.modes[m], exact: true });
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
    }

    // The two in town are one mark at first: a click lists both. The map starts at (1650, 7300) with 0.33 px a unit.
    await page.reload();
    const canvas = page.locator('canvas[data-ready]');
    await canvas.waitFor();
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const x = box.x + box.width / 2 + ((29.2125 - 29.18) * 42505 - 1650) * 0.33;
    const y = box.y + box.height / 2 + ((40.33 - 40.198) * 55525 - 7300) * 0.33;
    await page.mouse.click(x, y);
    await page.getByRole('heading', { name: 'Seçilen (2)' }).waitFor();
    await page.getByRole('button', { name: tr.complaints.map.showAll }).click();
    await page.getByRole('link', { name: '[ÖRNEK] Kaldırımda çukur', exact: true }).click();
    await page.waitForURL(/\/complaints\/c-1$/);
    assert.deepEqual(errors, []);
  });

  test('on a phone the list comes first and the filters unfold', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${panel.url}/complaints`);
    const status = page.getByLabel(tr.complaints.filters.status, { exact: true });
    assert.equal(await status.isVisible(), false);
    const first = (await page.getByRole('list', { name: tr.complaints.tabs.VISIBLE }).getByRole('listitem').first().boundingBox())!;
    assert.ok(first.y < 844, `the first record starts at ${first.y}px`);

    const button = page.getByRole('button', { name: new RegExp(tr.filterBox.title) });
    await button.click();
    assert.equal(await button.getAttribute('aria-expanded'), 'true');
    await status.selectOption('ASSIGNED');
    await page.getByRole('button', { name: tr.complaints.filters.apply }).click();
    await page.waitForURL(/status=ASSIGNED/);
    await page.getByText(tr.filterBox.active.replace('{n}', '1')).waitFor();
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390);
  });
});
