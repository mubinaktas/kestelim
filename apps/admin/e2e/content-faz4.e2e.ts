/**
 * End-to-end: Faz 4 content screens (K-142) as CONTENT_EDITOR against the fake API: events, map points, waste days,
 * outage notices, surveys. All data is `[ÖRNEK]`.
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

const day = (offset: number) => new Date(Date.now() + 3 * 3600 * 1000 + offset * 86400000).toISOString().slice(0, 10);
const TODAY = day(0);

describe('faz 4 content', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'CONTENT_EDITOR', totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    api.content.neighborhoods.push({ id: 'nh-1', name: '[ÖRNEK] Merkez Mahallesi', muhtarName: null, muhtarPhone: null, muhtarAddress: null, lat: null, lng: null, source: '[ÖRNEK]', sourceCheckedAt: '2026-12-01T00:00:00.000Z' });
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

  test('menu lists the five Faz 4 screens', async () => {
    const nav = page.getByRole('navigation', { name: 'Ana menü' }).first();
    for (const name of ['Etkinlikler', 'Haritadaki yerler', 'Çöp toplama günleri', 'Kesinti bildirimleri', 'Anketler']) await nav.getByRole('link', { name }).waitFor();
  });

  describe('events', { concurrency: false }, () => {
    test('a draft needs title, venue, start and a source; it is saved as a draft', async () => {
      await open('/content/events', 'Etkinlikler');
      await page.getByText('Yeni etkinlik ekle').click();
      await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
      await page.getByText('Başlığı yazın').waitFor();
      await page.locator('#ev-new-title').fill('[ÖRNEK] Kış konseri');
      await page.locator('#ev-new-desc').fill('[ÖRNEK] Ücretsiz konser.');
      await page.locator('#ev-new-venue').fill('[ÖRNEK] Kültür Merkezi');
      await page.locator('#ev-new-org').fill('[ÖRNEK] Kültür Müdürlüğü');
      await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
      await page.getByText('Başlangıç gününü ve saatini girin.').waitFor();
      await page.locator('#ev-new-sd').fill(day(10));
      await page.locator('#ev-new-ed').fill(day(9));
      await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
      await page.getByText('Bitiş, başlangıçtan sonra olmalı.').waitFor();
      await page.locator('#ev-new-ed').fill('');
      await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
      await page.getByText('Kaynağı yazın').waitFor();
      await page.locator('#ev-new-source').fill('[ÖRNEK] Kültür Müdürlüğü duyurusu');
      await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Kış konseri' });
      await item.getByText('Taslak').waitFor();
      assert.equal(api.faz4.events[0].publishedAt, null);
      assert.equal(api.faz4.events[0].startsAt, `${day(10)}T19:00:00+03:00`);
    });

    test('publish asks first; a published event cannot be deleted, it is cancelled with a reason', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Kış konseri' });
      await item.getByRole('button', { name: 'Yayınla' }).click();
      assert.equal(api.faz4.events[0].publishedAt, null, 'not published before confirming');
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('Yayında', { exact: true }).waitFor();
      assert.equal(await item.getByRole('button', { name: 'Sil' }).count(), 0);
      await item.getByRole('button', { name: 'Etkinliği iptal et' }).click();
      assert.equal(await item.getByRole('button', { name: 'İptal et ve bildir' }).isDisabled(), true, 'a reason is needed first');
      await item.getByLabel('İptal nedeni (vatandaşa gösterilir)').fill('[ÖRNEK] Hava koşulları');
      await item.getByRole('button', { name: 'İptal et ve bildir' }).click();
      assert.equal(api.faz4.events[0].cancelledAt, null, 'not cancelled before confirming');
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('İptal edildi', { exact: true }).waitFor();
      await item.getByText('İptal nedeni: [ÖRNEK] Hava koşulları').waitFor();
      assert.equal(api.faz4.events[0].cancelReason, '[ÖRNEK] Hava koşulları');
    });

    test('a cancelled event can be deleted after confirming', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Kış konseri' });
      await item.getByRole('button', { name: 'Sil' }).click();
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Bu süzgece uyan etkinlik yok.').waitFor();
      assert.equal(api.faz4.events.length, 0);
    });
  });

  describe('map points', { concurrency: false }, () => {
    test('coordinates, source and check day are required; the point is listed with its source', async () => {
      await open('/content/poi', 'Haritadaki yerler');
      await page.getByText('Yeni yer ekle').click();
      await page.locator('#poi-new-name').fill('[ÖRNEK] Toplanma alanı');
      await page.locator('#poi-new-cat').selectOption('ASSEMBLY_AREA');
      await page.getByRole('button', { name: 'Yeri kaydet' }).click();
      await page.getByText('Enlem ve boylamı sayı olarak girin').waitFor();
      await page.locator('#poi-new-lat').fill('40,21');
      await page.locator('#poi-new-lng').fill('29,22');
      await page.getByRole('button', { name: 'Yeri kaydet' }).click();
      await page.getByText('Bilginin kaynağını yazın').waitFor();
      await page.locator('#poi-new-source').fill('[ÖRNEK] AFAD listesi');
      await page.locator('#poi-new-checked').fill(TODAY);
      await page.getByRole('button', { name: 'Yeri kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Toplanma alanı' });
      await item.getByText('Toplanma alanı', { exact: true }).waitFor();
      await item.getByText(/Kaynak: \[ÖRNEK\] AFAD listesi/).waitFor();
      assert.equal(api.faz4.poi[0].lat, 40.21);
    });

    test('hiding asks first and shows the state in text; delete asks first', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Toplanma alanı' });
      await item.getByRole('button', { name: 'Haritadan kaldır' }).click();
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('Haritada gizli').waitFor();
      assert.equal(api.faz4.poi[0].active, false);
      await item.getByRole('button', { name: 'Sil' }).click();
      assert.equal(api.faz4.poi.length, 1);
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Bu süzgece uyan yer yok.').waitFor();
    });
  });

  describe('waste days', { concurrency: false }, () => {
    test('weekly day needs a neighborhood, dates and a source', async () => {
      await open('/content/waste', 'Çöp toplama günleri');
      await page.getByText('Haftalık gün ekle').click();
      await page.getByRole('button', { name: 'Günü kaydet' }).click();
      await page.getByText('Mahalleyi seçin.').waitFor();
      await page.locator('#ws-hood').selectOption('nh-1');
      await page.locator('#ws-day').selectOption('2');
      await page.getByRole('button', { name: 'Günü kaydet' }).click();
      await page.getByText('Geçerli bir tarih girin.').waitFor();
      await page.locator('#ws-from').fill(TODAY);
      await page.getByRole('button', { name: 'Günü kaydet' }).click();
      await page.getByText('Bilginin kaynağını yazın').waitFor();
      await page.locator('#ws-source').fill('[ÖRNEK] Temizlik İşleri yazısı');
      await page.locator('#ws-checked').fill(TODAY);
      await page.getByRole('button', { name: 'Günü kaydet' }).click();
      await page.getByText('[ÖRNEK] Merkez Mahallesi · Evsel çöp · Çarşamba').waitFor();
      assert.equal(api.faz4.wasteSchedules[0].weekday, 2);
    });

    test('weekly day can be edited in place with its source (K-147)', async () => {
      const id = api.faz4.wasteSchedules[0].id;
      await page.getByRole('button', { name: 'Düzenle: [ÖRNEK] Merkez Mahallesi, Evsel çöp, Çarşamba' }).click();
      const form = page.getByRole('form', { name: 'Toplama gününü düzenle' });
      await form.locator(`#ws-ed-${id}-day`).selectOption('4');
      await form.locator(`#ws-ed-${id}-time`).fill('[ÖRNEK] 07:00–10:00');
      await form.locator(`#ws-ed-${id}-checked`).fill('2099-01-01');
      await form.getByRole('button', { name: 'Toplama gününü kaydet' }).click();
      await form.getByText('ileri bir tarih olamaz').waitFor();
      await form.locator(`#ws-ed-${id}-checked`).fill(TODAY);
      await form.getByRole('button', { name: 'Toplama gününü kaydet' }).click();
      await page.getByText('[ÖRNEK] Merkez Mahallesi · Evsel çöp · Cuma').waitFor();
      assert.equal(api.faz4.wasteSchedules[0].weekday, 4);
      assert.equal(api.faz4.wasteSchedules[0].timeNote, '[ÖRNEK] 07:00–10:00');
      assert.equal(api.audit[0]!.action, 'WASTE_SCHEDULE_UPDATED');
    });

    test('exception: moved needs a new date; the same day twice shows the conflict; delete asks first', async () => {
      await page.getByText('Değişiklik ekle').click();
      await page.locator('#wx-date').fill(day(3));
      await page.locator('#wx-kind').selectOption('MOVED');
      await page.locator('#wx-reason').fill('[ÖRNEK] Bayram');
      await page.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await page.getByText('Taşındığı yeni günü girin.').waitFor();
      await page.locator('#wx-moved').fill(day(4));
      await page.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await page.getByText('Yeni tarih:').waitFor();
      assert.equal(api.faz4.wasteExceptions[0].kind, 'MOVED');
      await page.locator('#wx-date').fill(day(3));
      await page.locator('#wx-kind').selectOption('CANCELLED');
      await page.locator('#wx-reason').fill('[ÖRNEK] Aynı gün');
      await page.getByRole('button', { name: 'Değişikliği ekle' }).click();
      await page.getByText('için zaten bir değişiklik var').waitFor();
      const row = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Bayram' });
      await row.getByRole('button', { name: 'Sil' }).click();
      assert.equal(api.faz4.wasteExceptions.length, 1);
      await row.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Yaklaşan bir değişiklik yok.').waitFor();
      assert.equal(api.faz4.wasteExceptions.length, 0);
    });

    test('exception: corrected in place with PATCH (K-116/K-161); a clash shows the conflict; cancelled drops the new date', async () => {
      const add = async (date: string, reason: string) => {
        await page.locator('#wx-date').fill(date);
        await page.locator('#wx-kind').selectOption('CANCELLED');
        await page.locator('#wx-reason').fill(reason);
        await page.getByRole('button', { name: 'Değişikliği ekle' }).click();
        await page.getByText(reason).waitFor();
      };
      await add(day(5), '[ÖRNEK] Yanlış gün');
      await add(day(6), '[ÖRNEK] Başka gün');
      const id = api.faz4.wasteExceptions.find((x) => x.reason === '[ÖRNEK] Yanlış gün')!.id;
      const row = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Yanlış gün' });
      await row.getByRole('button', { name: /^Düzenle:/ }).click();
      const form = page.getByRole('form', { name: 'Değişikliği düzenle' });
      assert.equal(await form.locator(`#wx-ed-${id}-date`).inputValue(), day(5), 'form starts from the saved values');
      // Clash with the other day → API 409, nothing changes.
      await form.locator(`#wx-ed-${id}-date`).fill(day(6));
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await form.getByText('için zaten bir değişiklik var').waitFor();
      assert.equal(api.faz4.wasteExceptions.find((x) => x.id === id)!.date, day(5));
      // Move it to another day instead.
      await form.locator(`#wx-ed-${id}-date`).fill(day(5));
      await form.locator(`#wx-ed-${id}-kind`).selectOption('MOVED');
      await form.locator(`#wx-ed-${id}-moved`).fill(day(7));
      await form.locator(`#wx-ed-${id}-reason`).fill('[ÖRNEK] Bayram (düzeltildi)');
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await page.getByText('[ÖRNEK] Bayram (düzeltildi)').waitFor();
      await form.waitFor({ state: 'detached' });
      const saved = api.faz4.wasteExceptions.find((x) => x.id === id)!;
      assert.equal(saved.kind, 'MOVED');
      assert.equal(saved.movedTo, day(7));
      assert.equal(api.faz4.wasteExceptions.length, 2, 'edited in place, not deleted and re-added');
      assert.deepEqual(api.faz4.wasteExceptionPatches.at(-1), { neighborhoodId: null, type: null, date: day(5), kind: 'MOVED', movedTo: day(7), reason: '[ÖRNEK] Bayram (düzeltildi)' });
      assert.ok(api.audit.some((a) => a.action === 'WASTE_EXCEPTION_UPDATED' && a.entityId === id));
      // Back to "not collected": no target day is sent and the saved one is gone.
      await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Bayram (düzeltildi)' }).getByRole('button', { name: /^Düzenle:/ }).click();
      await form.locator(`#wx-ed-${id}-kind`).selectOption('CANCELLED');
      await form.getByRole('button', { name: 'Değişikliği kaydet' }).click();
      await form.waitFor({ state: 'detached' });
      assert.equal(api.faz4.wasteExceptions.find((x) => x.id === id)!.movedTo, null);
      assert.ok(!('movedTo' in api.faz4.wasteExceptionPatches.at(-1)!));
      // Cancel leaves it untouched.
      await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Bayram (düzeltildi)' }).getByRole('button', { name: /^Düzenle:/ }).click();
      await form.getByRole('button', { name: 'Vazgeç' }).click();
      await form.waitFor({ state: 'detached' });
      assert.equal(api.faz4.wasteExceptionPatches.length, 2);
    });
  });

  describe('outages', { concurrency: false }, () => {
    test('create with a push request; withdraw it; resolve locks editing', async () => {
      await open('/content/outages', 'Kesinti bildirimleri');
      await page.getByText('Yeni kesinti ekle').click();
      await page.locator('#out-new-title').fill('[ÖRNEK] Su kesintisi');
      await page.locator('#out-new-desc').fill('[ÖRNEK] Boru bakımı.');
      await page.locator('#out-new-sd').fill(TODAY);
      await page.locator('#out-new-st').fill('00:00');
      await page.getByRole('button', { name: 'Kesintiyi kaydet' }).click();
      await page.getByText('Kurumu yazın.').waitFor();
      await page.locator('#out-new-provider').fill('[ÖRNEK] Su İdaresi');
      await page.getByRole('button', { name: 'Kesintiyi kaydet' }).click();
      await page.getByText('Kaynağı yazın').waitFor();
      await page.locator('#out-new-source').fill('[ÖRNEK] Kurum duyurusu');
      await page.getByLabel('[ÖRNEK] Merkez Mahallesi').check();
      await page.getByLabel('Kaydedince etkilenen mahallelere bildirim gönder').check();
      await page.getByRole('button', { name: 'Kesintiyi kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Su kesintisi' });
      await item.getByText('Sürüyor').waitFor();
      await item.getByText('Bildirim istendi').waitFor();
      assert.deepEqual(api.faz4.outages[0].neighborhoodIds, ['nh-1']);
      await item.getByRole('button', { name: 'Bildirim isteğini geri çek' }).click();
      await item.getByText('Bildirim istendi').waitFor({ state: 'detached' });
      assert.equal(api.faz4.outages[0].pushRequestedAt, null);
      await item.getByRole('button', { name: 'Giderildi olarak işaretle' }).click();
      assert.equal(api.faz4.outages[0].resolvedAt, null, 'not resolved before confirming');
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('Giderildi', { exact: true }).first().waitFor();
      assert.equal(await item.getByRole('button', { name: 'Düzenle' }).count(), 0);
    });

    test('a sent push cannot be withdrawn (shown in text; API answers OUTAGE_PUSH_SENT)', async () => {
      api.faz4.outages[0].pushSentAt = new Date().toISOString();
      api.faz4.outages[0].pushRecipients = 12;
      await page.reload();
      await page.getByText('Bildirim gönderildi: 12 kişi').waitFor();
    });
  });

  describe('surveys', { concurrency: false }, () => {
    test('questions need two different options; a valid draft is saved as a draft', async () => {
      await open('/content/surveys', 'Anketler');
      await page.getByText('Yeni anket oluştur').click();
      await page.locator('#sv-new-title').fill('[ÖRNEK] Park anketi');
      await page.locator('#sv-new-desc').fill('[ÖRNEK] Parkta ne yapılsın?');
      await page.getByRole('button', { name: 'Anketi taslak olarak kaydet' }).click();
      await page.getByText('Başlangıç ve bitiş günlerini girin.').waitFor();
      await page.locator('#sv-new-sd').fill(day(1));
      await page.locator('#sv-new-ed').fill(day(8));
      await page.getByRole('button', { name: 'Anketi taslak olarak kaydet' }).click();
      await page.getByText('Soru 1: soru metnini yazın').waitFor();
      await page.locator('#sv-new-q0-text').fill('[ÖRNEK] Ne olsun?');
      await page.locator('#sv-new-q0-opts').fill('Oyun alanı\noyun alanı');
      await page.getByRole('button', { name: 'Anketi taslak olarak kaydet' }).click();
      await page.getByText('Soru 1: en az 2 farklı seçenek yazın.').waitFor();
      await page.locator('#sv-new-q0-opts').fill('Oyun alanı\nSpor aleti');
      await page.getByRole('button', { name: 'Anketi taslak olarak kaydet' }).click();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Park anketi' });
      await item.getByText('Taslak', { exact: true }).waitFor();
      assert.equal(api.faz4.surveys[0].questions[0].options.length, 2);
      assert.equal(api.faz4.surveys[0].opensAt, `${day(1)}T00:00:00+03:00`);
    });

    test('publish asks first; afterwards questions are not editable but the end can change', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Park anketi' });
      await item.getByRole('button', { name: 'Yayınla' }).click();
      assert.equal(api.faz4.surveys[0].publishedAt, null);
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('Henüz başlamadı').waitFor();
      await item.getByRole('button', { name: 'Düzenle' }).click();
      assert.equal(await item.getByText('Soru 1', { exact: true }).count(), 0, 'no question editor after publishing');
      await item.getByLabel('Bitiş günü').fill(day(9));
      await item.getByRole('button', { name: 'Anketi taslak olarak kaydet' }).click();
      await page.getByText(`${day(9).slice(8, 10)}.${day(9).slice(5, 7)}.${day(9).slice(0, 4)}`).first().waitFor();
      assert.ok(api.faz4.surveys[0].closesAt.startsWith(`${day(9)}T23:59:00`));
    });

    test('results show counts, percentages and turnout in text', async () => {
      const survey = api.faz4.surveys[0];
      survey.opensAt = new Date(Date.now() - 86400000).toISOString();
      const q = survey.questions[0];
      api.faz4.results[survey.id] = {
        surveyId: survey.id,
        ballots: 4,
        questions: [{ id: q.id, text: q.text, kind: 'SINGLE', options: [{ id: q.options[0].id, text: 'Oyun alanı', count: 3, percent: 75 }, { id: q.options[1].id, text: 'Spor aleti', count: 1, percent: 25 }] }],
        byNeighborhood: [{ neighborhoodId: 'nh-1', name: '[ÖRNEK] Merkez Mahallesi', ballots: 4 }],
      };
      await page.reload();
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Park anketi' });
      await item.getByText('Oylamaya açık').waitFor();
      await item.getByRole('button', { name: 'Sonuçları göster' }).click();
      await item.getByText('Oyun alanı: 3 (%75)').waitFor();
      await item.getByText('Spor aleti: 1 (%25)').waitFor();
      await item.getByText('[ÖRNEK] Merkez Mahallesi: 4 oy').waitFor();
    });

    test('closing asks first; a closed survey can be deleted after confirming', async () => {
      const item = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Park anketi' });
      await item.getByRole('button', { name: 'Şimdi kapat' }).click();
      assert.ok(Date.parse(api.faz4.surveys[0].closesAt) > Date.now(), 'not closed before confirming');
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await item.getByText('Kapandı').waitFor();
      await item.getByRole('button', { name: 'Sil' }).click();
      await item.getByRole('button', { name: 'Evet, devam et' }).click();
      await page.getByText('Henüz anket yok.').waitFor();
    });
  });

  test('every change reached the audit trail', () => {
    const actions = new Set(api.audit.map((r) => r.action));
    for (const a of ['EVENT_CREATED', 'EVENT_CANCELLED', 'POI_CREATED', 'WASTE_SCHEDULE_CREATED', 'WASTE_EXCEPTION_DELETED', 'OUTAGE_RESOLVED', 'SURVEY_PUBLISHED', 'SURVEY_DELETED']) assert.ok(actions.has(a), a);
  });

  test('unit staff cannot open any Faz 4 content screen', async () => {
    api.staff.role = 'STAFF';
    for (const path of ['events', 'poi', 'waste', 'outages', 'surveys']) {
      await page.goto(`${panel.url}/content/${path}`);
      await page.getByRole('heading', { name: 'Bu sayfa için yetkiniz yok' }).waitFor();
    }
    api.staff.role = 'CONTENT_EDITOR';
  });
});
