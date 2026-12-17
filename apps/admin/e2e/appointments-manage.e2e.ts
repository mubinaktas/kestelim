/**
 * End-to-end: appointment set-up (K-075) against the fake API — a UNIT_MANAGER adds a service with documents and
 * rules, builds the weekly plan, opens slots and closes a day; desk STAFF has no access; an ADMIN adds a unit.
 * All data `[ÖRNEK]`.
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

const UNITS = [
  { id: 'u-zabita', name: '[ÖRNEK] Zabıta Müdürlüğü' },
  { id: 'u-imar', name: '[ÖRNEK] İmar Müdürlüğü' },
];

async function setUp(role: string) {
  const api = await startFakeApi({ role, unitIds: ['u-zabita'], units: UNITS.map((u) => ({ ...u })), totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
  const panel = await startPanel(api.url);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await login(page, panel.url, api);
  return { api, panel, browser, page };
}

describe('appointment set-up as unit manager', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    ({ api, panel, browser, page } = await setUp('UNIT_MANAGER'));
    const now = Date.now();
    api.services.push({ id: 's1', unitId: 'u-zabita', name: '[ÖRNEK] İşyeri açma başvurusu', requiredDocuments: [], active: true, requiresAppointment: true });
    api.slots.push({ id: 'sl-1', serviceId: 's1', startsAt: new Date(now + 3 * 86400000).toISOString(), endsAt: new Date(now + 3 * 86400000 + 900000).toISOString(), capacity: 1, booked: 1 });
    api.appointments.push({ id: 'ap-1', unitId: 'u-zabita', slotId: 'sl-1', serviceId: 's1', status: 'BOOKED', code: 'K7M2QX', channel: 'APP', citizen: { fullName: '[ÖRNEK] Vatandaş', phone: '+905550000000' }, note: null, completedAt: null });
  });

  after(async () => {
    await browser?.close();
    await panel?.stop();
    await api?.close();
  });

  test('reached from the desk; unit details are read-only, no unit creation', async () => {
    await page.goto(`${panel.url}/appointments`);
    await page.getByRole('link', { name: 'Birim ve hizmet ayarları' }).click();
    await page.waitForURL(/\/appointments\/manage\?unit=u-zabita/);
    await page.getByRole('heading', { name: 'Birim bilgileri' }).waitFor();
    await page.getByText('Birim bilgilerini yalnızca sistem yöneticisi değiştirebilir.').waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Yeni birim' }).count(), 0);
    assert.deepEqual(await page.getByLabel('Birim').locator('option').allTextContents(), ['[ÖRNEK] Zabıta Müdürlüğü']);
    await page.getByText('Haftalık plan yok: randevu açılmaz').waitFor();
  });

  test('new service: rule out of range is explained; documents one per line', async () => {
    await page.getByText('Yeni hizmet', { exact: true }).click();
    const form = page.getByRole('form', { name: 'Yeni hizmet' });
    await form.getByLabel('Hizmet adı').fill('[ÖRNEK] Ruhsat yenileme');
    await form.getByLabel('Gerekli belgeler').fill('- [ÖRNEK] Kimlik\n[ÖRNEK] Eski ruhsat\n\n[örnek] kimlik');
    await form.getByLabel('İşlem süresi (dakika)').fill('20');
    await form.getByLabel('Kişi başı günlük randevu').fill('50');
    await form.getByRole('button', { name: 'Hizmeti ekle' }).click();
    await form.getByText('İzin verilen aralık: 1–10.').waitFor();
    assert.equal(api.services.length, 1, 'nothing sent to the API yet');

    await form.getByLabel('Kişi başı günlük randevu').fill('3');
    await form.getByRole('button', { name: 'Hizmeti ekle' }).click();
    await page.waitForURL(/\/appointments\/manage\/services\/s-2\?unit=u-zabita/);
    await page.getByRole('heading', { name: '[ÖRNEK] Ruhsat yenileme' }).waitFor();
    const svc = api.services.find((s) => s.id === 's-2')!;
    assert.deepEqual(svc.requiredDocuments, ['[ÖRNEK] Kimlik', '[ÖRNEK] Eski ruhsat']);
    assert.deepEqual(svc.bookingRules, { maxPerDay: 3 });
    assert.equal(svc.durationMinutes, 20);
  });

  test('weekly plan: wrong row is caught before the API, overlap warned, saved in minutes', async () => {
    await page.getByText('Plan boş. “Satır ekle” ile başlayın.').waitFor();
    await page.getByRole('button', { name: 'Satır ekle' }).click();
    await page.locator('#tpl-0-start').fill('12:00');
    await page.locator('#tpl-0-end').fill('08:30');
    await page.getByRole('button', { name: 'Planı kaydet' }).click();
    await page.getByText('1. satırda sorun var: bitiş başlangıçtan sonra olmalı').waitFor();
    assert.equal(api.calls['admin/services/s-2/templates'] ?? 0, 0);

    await page.locator('#tpl-0-start').fill('08:30');
    await page.locator('#tpl-0-end').fill('12:00');
    await page.locator('#tpl-0-slot').fill('20');
    await page.locator('#tpl-0-cap').fill('2');
    await page.getByText('10 aralık/gün · son 10 dk boş kalır').waitFor();
    await page.getByRole('button', { name: 'Kopyala: 1' }).click();
    await page.getByText('1. ve 2. satır aynı gün ve saatte çakışıyor', { exact: false }).waitFor();
    await page.locator('#tpl-1-wd').selectOption({ label: 'Çarşamba' });
    assert.equal(await page.getByText('aynı gün ve saatte çakışıyor', { exact: false }).count(), 0);

    await page.getByRole('button', { name: 'Planı kaydet' }).click();
    await page.getByText(/Plan kaydedildi/).waitFor();
    const tpl = api.services.find((s) => s.id === 's-2')!.templates!;
    assert.deepEqual(
      tpl.map((t) => [t.weekday, t.startMinute, t.endMinute, t.slotMinutes, t.capacity]),
      [
        [0, 510, 720, 20, 2],
        [2, 510, 720, 20, 2],
      ],
    );
  });

  test('open slots now', async () => {
    await page.getByLabel('Kaç gün ileri', { exact: true }).fill('7');
    await page.getByRole('button', { name: 'Saatleri aç' }).click();
    await page.getByText('20 yeni saat aralığı açıldı.').waitFor();
    assert.ok(api.calls['admin/services/s-2'] > 0, 'the service is read with GET /admin/services/{id} (K-109)');
  });

  test('closure asks once more with the exact range, then reports cancelled bookings', async () => {
    await page.getByRole('link', { name: 'Hizmetlere dön' }).click();
    await page.waitForURL(/\/appointments\/manage\?unit=u-zabita/);
    const form = page.getByRole('form', { name: 'Kapanış (tatil, izin, toplantı)' });
    await form.getByRole('button', { name: 'Kapat' }).click();
    await page.getByText('Başlangıç gününü seçin; saatleri SS:DD biçiminde yazın.').waitFor();

    const day = new Date(api.slots[0].startsAt).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
    await form.getByLabel('Başlangıç günü').fill(day);
    await form.getByLabel('Neden (vatandaşa bildirilir)').fill('[ÖRNEK] Resmî tatil');
    await form.getByRole('button', { name: 'Kapat' }).click();
    await page.getByText(/arası kapatılsın mı\?/).waitFor();
    assert.equal(api.exceptions.length, 0, 'nothing sent before confirming');
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('1 saat aralığı kapatıldı, 1 randevu iptal edildi ve vatandaşlara bildirildi.').waitFor();
    assert.equal(api.exceptions.length, 1);
    assert.equal(api.exceptions[0].serviceId, null);
    assert.equal(Date.parse(api.exceptions[0].endsAt) - Date.parse(api.exceptions[0].startsAt), 86400000, 'whole Istanbul day');
    assert.equal(api.appointments[0].status, 'CANCELLED_BY_UNIT');
    await page.getByRole('heading', { name: 'Süren ve yaklaşan kapanışlar' }).waitFor();
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Resmî tatil' }).filter({ hasText: 'Birimin tüm hizmetleri' }).waitFor();
  });

  test('lifting a closure asks first, reopens slots and leaves cancelled bookings cancelled', async () => {
    const row = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Resmî tatil' });
    await row.getByRole('button', { name: 'Kapanışı kaldır' }).click();
    await row.getByText(/iptal edilen randevular iptal kalır/).waitFor();
    assert.equal(api.exceptions.length, 1, 'not lifted before confirming');
    await row.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Kapanış kaldırıldı; 1 saat yeniden açıldı.').waitFor();
    await page.getByText('Süren ya da yaklaşan kapanış yok.').waitFor();
    assert.equal(api.exceptions.length, 0);
    assert.equal(api.appointments[0].status, 'CANCELLED_BY_UNIT');
  });

  test('a service name that already exists in the unit is explained (SERVICE_NAME_TAKEN)', async () => {
    await page.getByText('Yeni hizmet', { exact: true }).click();
    const form = page.getByRole('form', { name: 'Yeni hizmet' });
    await form.getByLabel('Hizmet adı').fill('[ÖRNEK] İşyeri açma başvurusu');
    await form.getByLabel('İşlem süresi (dakika)').fill('20');
    await form.getByLabel('Kişi başı günlük randevu').fill('3');
    await form.getByRole('button', { name: 'Hizmeti ekle' }).click();
    await form.getByText('Bu birimde aynı adla bir hizmet zaten var.').waitFor();
  });

  test('a service outside the scope is not shown', async () => {
    api.services.push({ id: 's-imar', unitId: 'u-imar', name: '[ÖRNEK] İmar durumu', requiredDocuments: [], active: true, requiresAppointment: true });
    await page.goto(`${panel.url}/appointments/manage/services/s-imar?unit=u-imar`);
    await page.getByText('Hizmet bulunamadı ya da yetkiniz dışında.').waitFor();
  });
});

describe('appointment set-up access', { concurrency: false }, () => {
  test('desk STAFF: no link, page forbidden', async () => {
    const { api, panel, browser, page } = await setUp('STAFF');
    try {
      await page.goto(`${panel.url}/appointments`);
      await page.getByRole('link', { name: 'Telefonla / gişede randevu' }).waitFor();
      assert.equal(await page.getByRole('link', { name: 'Birim ve hizmet ayarları' }).count(), 0);
      await page.goto(`${panel.url}/appointments/manage`);
      await page.getByText('Bu sayfa için yetkiniz yok').waitFor();
    } finally {
      await browser.close();
      await panel.stop();
      await api.close();
    }
  });

  test('ADMIN adds a unit with its source and edits it', async () => {
    const { api, panel, browser, page } = await setUp('ADMIN');
    try {
      await page.goto(`${panel.url}/appointments/manage`);
      const add = page.getByRole('form', { name: 'Yeni birim' });
      await add.getByLabel('Birim adı').fill('[ÖRNEK] Zabıta Müdürlüğü');
      await add.getByRole('button', { name: 'Birimi ekle' }).click();
      await add.getByText('Bu ad zaten kullanılıyor. Farklı bir ad yazın.').waitFor();
      await add.getByLabel('Birim adı').fill('[ÖRNEK] Kültür Müdürlüğü');
      await add.getByLabel('Bilginin kaynağı').fill('[ÖRNEK] test');
      await add.getByRole('button', { name: 'Birimi ekle' }).click();
      await page.waitForURL(/unit=u-3/);
      const edit = page.getByRole('form', { name: 'Birimi düzenle' });
      assert.equal(await edit.getByLabel('Birim adı').inputValue(), '[ÖRNEK] Kültür Müdürlüğü');
      await edit.getByLabel('Vatandaş uygulamasında göster').uncheck();
      await edit.getByRole('button', { name: 'Kaydet' }).click();
      await page.getByText('Bu birim pasif: vatandaş uygulamasında görünmez.').waitFor();
      assert.equal((api.staff.units.find((u) => u.id === 'u-3') as { active?: boolean }).active, false);
    } finally {
      await browser.close();
      await panel.stop();
      await api.close();
    }
  });
});
