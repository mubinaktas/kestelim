/**
 * End-to-end: content management (K-080, K-140) as CONTENT_EDITOR against the fake API: market calendar and
 * exceptions, announcements, emergency numbers, muhtars, scenery gallery. All data is `[ÖRNEK]`.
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

const TODAY = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

describe('content management', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'CONTENT_EDITOR', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    api.content.neighborhoods.push({ id: 'nh-1', name: '[ÖRNEK] Merkez Mahallesi', muhtarName: null, muhtarPhone: null, muhtarAddress: null, lat: null, lng: null, source: '[ÖRNEK] kayıt', sourceCheckedAt: '2026-12-01T00:00:00.000Z' });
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

  const open = async (path: string, heading: string) => {
    await page.goto(`${panel.url}${path}`);
    await page.getByRole('heading', { name: heading, level: 1 }).waitFor();
  };

  test('menu lists the five content screens for a content editor', async () => {
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    for (const name of ['Semt pazarları', 'Duyurular', 'Acil numaralar', 'Mahalle ve muhtarlar', 'Manzara galerisi']) await nav.getByRole('link', { name }).waitFor();
    await nav.getByRole('link', { name: 'Randevular' }).waitFor({ state: 'detached', timeout: 1000 });
  });

  describe('markets', { concurrency: false }, () => {
    test('a market needs a source and a past-or-today check day before anything is sent', async () => {
      await open('/content/markets', 'Semt pazarları');
      await page.getByText('Yeni pazar ekle').click();
      await page.locator('#mk-new-name').fill('[ÖRNEK] Salı Pazarı');
      await page.locator('#mk-new-address').fill('[ÖRNEK] Merkez Mah. pazar yeri');
      await page.getByRole('button', { name: 'Pazarı kaydet' }).click();
      await page.getByText('Bilginin kaynağını yazın').waitFor();
      assert.equal(api.content.markets.length, 0);
      await page.locator('#mk-new-source').fill('[ÖRNEK] Zabıta yazısı 2026/1');
      await page.locator('#mk-new-checked').fill('2099-01-01');
      await page.getByRole('button', { name: 'Pazarı kaydet' }).click();
      await page.getByText('ileri bir tarih olamaz').waitFor();
      await page.locator('#mk-new-checked').fill(TODAY);
      await page.locator('#mk-new-hood').selectOption('nh-1');
      await page.getByRole('button', { name: 'Pazarı kaydet' }).click();
      await page.getByRole('heading', { name: '[ÖRNEK] Salı Pazarı' }).waitFor();
      assert.equal(api.content.markets[0].neighborhoodId, 'nh-1');
    });

    test('weekly rule: closing before opening is caught; a valid rule shows; the same rule again shows the conflict', async () => {
      const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Salı Pazarı' }).first();
      await card.getByText('Haftalık kural ekle').click();
      await card.getByLabel('Kapanış', { exact: true }).fill('07:00');
      await card.getByLabel('Başlangıç tarihi').fill('2026-01-01');
      await card.getByRole('button', { name: 'Kuralı ekle' }).click();
      await page.getByText('Kapanış saati açılıştan sonra olmalı.').waitFor();
      assert.equal(api.content.markets[0].schedule.length, 0);
      await card.getByLabel('Kapanış', { exact: true }).fill('18:00');
      await card.getByLabel('Gün', { exact: true }).selectOption('1');
      await card.getByRole('button', { name: 'Kuralı ekle' }).click();
      await page.getByText('Salı 08:00–18:00').waitFor();
      assert.equal(api.content.markets[0].schedule[0].weekday, 1);
      await card.getByLabel('Başlangıç tarihi').fill('2026-01-01');
      await card.getByRole('button', { name: 'Kuralı ekle' }).click();
      await page.getByText('aynı gün ve aynı başlangıç tarihli bir kural zaten var').waitFor();
    });

    test('exception: moved needs an address; it shows as a warning and is removed after confirming', async () => {
      const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Salı Pazarı' }).first();
      await card.getByText('Değişiklik ekle').click();
      await card.getByLabel('Tarih', { exact: true }).fill('2026-12-15');
      await card.getByLabel('Tür').selectOption('MOVED');
      await card.getByLabel('Vatandaşa gösterilecek açıklama').fill('[ÖRNEK] Yol çalışması nedeniyle taşındı.');
      await card.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await page.getByText('Pazarın taşındığı adresi yazın.').waitFor();
      await card.getByLabel('Yeni adres').fill('[ÖRNEK] Park yanı');
      await card.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await page.getByText('Yeni adres: [ÖRNEK] Park yanı').waitFor();
      assert.equal(api.content.markets[0].exceptions[0].type, 'MOVED');
      const ex = card.getByRole('listitem').filter({ hasText: '15.12.2026' });
      await ex.getByRole('button', { name: 'Değişikliği sil' }).click();
      assert.equal(api.content.markets[0].exceptions.length, 1, 'not deleted before confirming');
      await ex.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Yaklaşan bir değişiklik yok.').waitFor();
      assert.equal(api.content.markets[0].exceptions.length, 0);
    });

    test('weekly rule can be edited in place (K-147); a clash with another rule shows the conflict', async () => {
      const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Salı Pazarı' }).first();
      const ruleId = api.content.markets[0].schedule[0].id;
      await card.getByRole('button', { name: 'Düzenle: Salı 08:00–18:00' }).click();
      const form = card.getByRole('form', { name: 'Haftalık kuralı düzenle' });
      await form.getByLabel('Kapanış', { exact: true }).fill('07:00');
      await form.getByRole('button', { name: 'Kuralı kaydet' }).click();
      await form.getByText('Kapanış saati açılıştan sonra olmalı.').waitFor();
      await form.getByLabel('Kapanış', { exact: true }).fill('13:00');
      await form.getByLabel('Gün', { exact: true }).selectOption('3');
      await form.getByLabel('Bitiş tarihi').fill('2026-12-31');
      await form.getByRole('button', { name: 'Kuralı kaydet' }).click();
      await card.getByText('Perşembe 08:00–13:00').waitFor();
      const rule = api.content.markets[0].schedule.find((r: { id: string }) => r.id === ruleId);
      assert.equal(rule.weekday, 3);
      assert.equal(rule.closesAt, '13:00');
      assert.equal(rule.activeTo, '2026-12-31');
      assert.equal(api.audit[0]!.action, 'MARKET_SCHEDULE_UPDATED');
    });

    test('day exception can be edited: a cancellation becomes a time change (K-147)', async () => {
      const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Salı Pazarı' }).first();
      // The "Değişiklik ekle" box is still open from the previous test.
      await card.getByLabel('Tarih', { exact: true }).fill('2026-12-22');
      await card.getByLabel('Tür').selectOption('CANCELLED');
      await card.getByLabel('Vatandaşa gösterilecek açıklama').fill('[ÖRNEK] Bayram nedeniyle kurulmayacak.');
      await card.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await card.getByText('22.12.2026').first().waitFor();
      await card.getByRole('button', { name: 'Düzenle: 22.12.2026' }).click();
      const form = card.getByRole('form', { name: 'Günlük değişikliği düzenle' });
      await form.getByLabel('Tür').selectOption('TIME_CHANGED');
      await form.getByLabel('Vatandaşa gösterilecek açıklama').fill('[ÖRNEK] Yarım gün kurulacak.');
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await form.getByText('Yeni açılış', { exact: false }).first().waitFor();
      await form.getByLabel('Yeni açılış').fill('08:00');
      await form.getByLabel('Yeni kapanış').fill('12:00');
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await card.getByText('[ÖRNEK] Yarım gün kurulacak.').waitFor();
      const ex = api.content.markets[0].exceptions.find((x: { date: string }) => x.date === '2026-12-22');
      assert.equal(ex.type, 'TIME_CHANGED');
      assert.equal(ex.newClosesAt, '12:00');
      assert.equal(api.audit[0]!.action, 'MARKET_EXCEPTION_UPDATED');
    });

    test('hiding a market asks first', async () => {
      const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Salı Pazarı' }).first();
      await card.getByRole('button', { name: 'Listeden kaldır' }).click();
      await card.getByRole('button', { name: 'Evet, devam et' }).click();
      await card.getByText('Listede gizli').waitFor();
      assert.equal(api.content.markets[0].active, false);
    });
  });

  describe('announcements', { concurrency: false }, () => {
    test('create with a window and a push request; shown as live with the push badge', async () => {
      await open('/content/announcements', 'Duyurular');
      await page.getByText('Yeni duyuru ekle').click();
      await page.locator('#an-new-title').fill('[ÖRNEK] Su kesintisi');
      await page.getByRole('button', { name: 'Duyuruyu kaydet' }).click();
      await page.getByText('Açıklamayı yazın').waitFor();
      await page.locator('#an-new-body').fill('[ÖRNEK] Yarın 09:00-12:00 arası su kesintisi.');
      await page.getByRole('button', { name: 'Duyuruyu kaydet' }).click();
      await page.getByText('Geçerli bir tarih girin.').waitFor();
      await page.locator('#an-new-sd').fill('2026-12-01');
      await page.locator('#an-new-ed').fill('2026-11-30');
      await page.locator('#an-new-et').fill('10:00');
      await page.getByRole('button', { name: 'Duyuruyu kaydet' }).click();
      await page.getByText('Bitiş, başlangıçtan sonra olmalı.').waitFor();
      await page.locator('#an-new-ed').fill('2099-12-31');
      await page.locator('#an-new-type').selectOption('OUTAGE');
      await page.getByLabel('[ÖRNEK] Merkez Mahallesi').check();
      await page.getByLabel('Yayın başlayınca hedef kitleye bildirim gönder').check();
      await page.getByRole('button', { name: 'Duyuruyu kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Su kesintisi' });
      await item.waitFor();
      await item.getByText('Yayında').waitFor();
      await item.getByText('Bildirim istendi').waitFor();
      await item.getByText('Hedef: [ÖRNEK] Merkez Mahallesi').waitFor();
      const saved = api.content.announcements[0];
      assert.equal(saved.publishStartAt, '2026-12-01T09:00:00+03:00');
      assert.equal(saved.type, 'OUTAGE');
      assert.deepEqual(saved.targetNeighborhoodIds, ['nh-1']);
    });

    test('edit the text, filter by type, delete after confirming', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Su kesintisi' });
      await item.getByRole('button', { name: 'Düzenle' }).click();
      await item.getByLabel('Başlık').fill('[ÖRNEK] Su kesintisi (güncel)');
      await item.getByRole('button', { name: 'Duyuruyu kaydet' }).click();
      await page.getByRole('heading', { name: '[ÖRNEK] Su kesintisi (güncel)' }).waitFor();
      await page.goto(`${panel.url}/content/announcements?type=EVENT`);
      await page.getByText('Bu süzgece uyan duyuru yok.').waitFor();
      await page.goto(`${panel.url}/content/announcements?type=OUTAGE`);
      const again = page.getByRole('listitem').filter({ hasText: 'güncel' });
      await again.getByRole('button', { name: 'Sil' }).click();
      assert.equal(api.content.announcements.length, 1);
      await again.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Bu süzgece uyan duyuru yok.').waitFor();
      assert.equal(api.content.announcements.length, 0);
    });
  });

  describe('emergency numbers', { concurrency: false }, () => {
    test('number format and source are checked; a valid number is listed with its source', async () => {
      await open('/content/contacts', 'Acil ve önemli numaralar');
      await page.getByText('Yeni numara ekle').click();
      await page.locator('#ec-new-name').fill('[ÖRNEK] Acil Çağrı');
      await page.locator('#ec-new-number').fill('abc');
      await page.locator('#ec-new-cat').fill('ACIL');
      await page.getByRole('button', { name: 'Numarayı kaydet' }).click();
      await page.getByText('Telefon numarasını rakamlarla girin').waitFor();
      await page.locator('#ec-new-number').fill('112');
      await page.getByRole('button', { name: 'Numarayı kaydet' }).click();
      await page.getByText('Bilginin kaynağını yazın').waitFor();
      await page.locator('#ec-new-source').fill('[ÖRNEK] Resmî site');
      await page.locator('#ec-new-checked').fill(TODAY);
      await page.getByRole('button', { name: 'Numarayı kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Acil Çağrı' });
      await item.waitFor();
      await item.getByText(/Kaynak: \[ÖRNEK\] Resmî site/).waitFor();
      assert.equal(api.content.contacts[0].number, '112');
    });

    test('delete after confirming', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Acil Çağrı' });
      await item.getByRole('button', { name: 'Sil' }).click();
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Henüz numara yok.').waitFor();
      assert.equal(api.content.contacts.length, 0);
    });
  });

  describe('neighborhoods and muhtars', { concurrency: false }, () => {
    test('changing the muhtar needs a new check day; then it shows in the list; duplicate name is explained', async () => {
      await open('/content/neighborhoods', 'Mahalleler ve muhtarlar');
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Merkez Mahallesi' });
      await item.getByRole('button', { name: 'Düzenle' }).click();
      await item.getByLabel('Muhtar adı').fill('[ÖRNEK] Deneme Muhtar');
      await item.getByLabel('Muhtar telefonu').fill('0224 000 00 09');
      await item.getByLabel('Kontrol edildiği gün').fill('');
      await item.getByRole('button', { name: 'Mahalleyi kaydet' }).click();
      await page.getByText('Kaynağın kontrol edildiği günü girin.').waitFor();
      await item.getByLabel('Kontrol edildiği gün').fill(TODAY);
      await item.getByRole('button', { name: 'Mahalleyi kaydet' }).click();
      await page.getByText('[ÖRNEK] Deneme Muhtar · 0224 000 00 09').waitFor();
      assert.equal(api.content.neighborhoods[0].muhtarPhone, '0224 000 00 09');

      await page.getByText('Yeni mahalle ekle').click();
      await page.locator('#nh-new-name').fill('[ÖRNEK] Merkez Mahallesi');
      await page.locator('#nh-new-source').fill('[ÖRNEK] kayıt');
      await page.locator('#nh-new-checked').fill(TODAY);
      await page.getByRole('button', { name: 'Mahalleyi kaydet' }).last().click();
      await page.getByText('Bu adla kayıtlı bir mahalle zaten var.').waitFor();
    });
  });

  describe('gallery', { concurrency: false }, () => {
    test('upload needs a file and the rights fields; sent as multipart with the photo', async () => {
      await open('/content/gallery', 'Manzara galerisi');
      await page.getByText('Yeni fotoğraf yükle').click();
      await page.getByRole('button', { name: 'Fotoğrafı yükle' }).click();
      await page.getByText('Bir fotoğraf dosyası seçin').waitFor();
      await page.locator('#gal-file').setInputFiles({ name: 'ornek.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('[ÖRNEK] not really a jpeg') });
      await page.locator('#gal-new-title').fill('[ÖRNEK] Dağ manzarası');
      await page.getByRole('button', { name: 'Fotoğrafı yükle' }).click();
      await page.getByText('Fotoğrafçının adını yazın.').waitFor();
      await page.locator('#gal-new-by').fill('[ÖRNEK] Ayşe Fotoğrafçı');
      await page.locator('#gal-new-lic').selectOption('CONTEST_CONSENT');
      await page.getByRole('button', { name: 'Fotoğrafı yükle' }).click();
      await page.getByText('Bu lisans için izin kaydını yazın').waitFor();
      assert.equal(api.content.gallery.length, 0);
      await page.locator('#gal-new-note').fill('[ÖRNEK] Rıza formu 12');
      await page.getByRole('button', { name: 'Fotoğrafı yükle' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Dağ manzarası' });
      await item.waitFor();
      await item.getByText('Yarışma gönderenin rızası').waitFor();
      assert.ok((api.content.lastUpload?.fileBytes ?? 0) > 0);
      assert.equal(api.content.lastUpload?.fields.photographer, '[ÖRNEK] Ayşe Fotoğrafçı');
    });

    test('hide shows the state in text; delete asks first', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Dağ manzarası' });
      await item.getByRole('button', { name: 'Gizle' }).click();
      await item.getByText('Ana sayfada gizli').waitFor();
      assert.equal(api.content.gallery[0].active, false);
      await item.getByRole('button', { name: 'Sil' }).click();
      assert.equal(api.content.gallery.length, 1);
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Henüz fotoğraf yok.').waitFor();
      assert.equal(api.content.gallery.length, 0);
    });
  });

  test('every change reached the audit trail', () => {
    const actions = new Set(api.audit.map((r) => r.action));
    for (const a of ['MARKET_CREATED', 'MARKET_SCHEDULE_ADDED', 'MARKET_EXCEPTION_DELETED', 'ANNOUNCEMENT_CREATED', 'EMERGENCY_CONTACT_CREATED', 'NEIGHBORHOOD_UPDATED', 'GALLERY_PHOTO_ADDED']) assert.ok(actions.has(a), a);
  });

  test('unit staff cannot open any content screen', async () => {
    api.staff.role = 'STAFF';
    for (const path of ['markets', 'announcements', 'contacts', 'neighborhoods', 'gallery']) {
      await page.goto(`${panel.url}/content/${path}`);
      await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    }
    api.staff.role = 'CONTENT_EDITOR';
  });
});
