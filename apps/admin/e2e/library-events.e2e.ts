/**
 * End-to-end: library events (K-144) as LIBRARY_STAFF against the fake API — create with checks, seats/waiting list,
 * edit (capacity floor), door check-in by spoken code, cancel with notification count. All data `[ÖRNEK]`.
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
const MIN = 60_000;
const day = (offset: number) => new Date(Date.now() + 3 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const R1 = '0190a1b2-c3d4-7e5f-8a9b-0000000000e1';

describe('library events', { concurrency: false }, () => {
  let api: FakeApi;
  let panel: { url: string; stop(): Promise<void> };
  let browser: Browser;
  let page: Page;

  before(async () => {
    api = await startFakeApi({ role: 'LIBRARY_STAFF', unitIds: ['u-lib'], units: [{ id: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi' }], totpSecret: TEST_SECRET, totpEnabled: true, mustChangePassword: false });
    const now = Date.now();
    const iso = (ms: number) => new Date(ms).toISOString();
    api.library.events.push({ id: 'lev-seed', unitId: 'u-lib', title: '[ÖRNEK] Masal saati', description: null, place: '[ÖRNEK] Çocuk bölümü', audienceNote: '7–12 yaş', startsAt: iso(now + 10 * MIN), endsAt: iso(now + 70 * MIN), capacity: 3, waitlistCapacity: 2, maxSeatsPerRegistration: 2, registrationOpensAt: null, status: 'ACTIVE', cancelReason: null });
    const reg = (id: string, status: string, seats: number, code: string, name: string, at: number) => ({ id, eventId: 'lev-seed', status, seats, code, citizen: { fullName: name }, createdAt: iso(at), promotedAt: null, checkedInAt: null });
    api.library.registrations.push(reg(R1, 'REGISTERED', 2, 'AB12CD', '[ÖRNEK] Ayşe Veli', now - 60 * MIN), reg('r2', 'REGISTERED', 1, 'EF34GH', '[ÖRNEK] Mehmet Okur', now - 50 * MIN), reg('r3', 'WAITLISTED', 1, 'JK56LM', '[ÖRNEK] Zeynep Bekler', now - 40 * MIN));
    // A finished event 60 days back (outside the list's 30 days) and one of another library (K-117 / K-162).
    api.library.events.push({ id: 'lev-old', unitId: 'u-lib', title: '[ÖRNEK] Eski söyleşi', description: null, place: null, audienceNote: null, startsAt: iso(now - 60 * 86400e3), endsAt: iso(now - 60 * 86400e3 + 120 * MIN), capacity: 10, waitlistCapacity: 0, maxSeatsPerRegistration: 2, registrationOpensAt: null, status: 'ACTIVE', cancelReason: null, createdAt: '2026-10-01T07:00:00.000Z', updatedAt: '2026-10-02T07:00:00.000Z' });
    api.library.events.push({ id: 'lev-other', unitId: 'u-other', title: '[ÖRNEK] Başka kütüphane', description: null, place: null, audienceNote: null, startsAt: iso(now + 86400e3), endsAt: iso(now + 86400e3 + 60 * MIN), capacity: 5, waitlistCapacity: 0, maxSeatsPerRegistration: 1, registrationOpensAt: null, status: 'ACTIVE', cancelReason: null });
    const old = (id: string, status: string, seats: number) => ({ id, eventId: 'lev-old', status, seats, code: 'ZZ99ZZ', citizen: { fullName: '[ÖRNEK] Katılımcı' }, createdAt: iso(now - 61 * 86400e3), promotedAt: null, checkedInAt: null });
    api.library.registrations.push(old('o1', 'ATTENDED', 2), old('o2', 'ATTENDED', 1), old('o3', 'NO_SHOW', 1), old('o4', 'CANCELLED', 1));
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

  const open = async () => {
    await page.goto(`${panel.url}/library/events?unit=u-lib`);
    await page.getByRole('heading', { name: 'Kütüphane etkinlikleri' }).waitFor();
  };

  test('tab lists events with seats and waiting list', async () => {
    await page.goto(`${panel.url}/library?unit=u-lib`);
    await page.getByRole('link', { name: 'Etkinlikler' }).click();
    await page.getByRole('heading', { name: 'Kütüphane etkinlikleri' }).waitFor();
    const card = page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Masal saati' });
    await card.getByText('Kontenjan 3 · Boş 0 · Bekleme listesi 1/2').waitFor();
    await card.getByText('Kayıt açık').waitFor();
  });

  test('new event is checked before sending and then listed', async () => {
    await open();
    await page.getByText('Yeni etkinlik ekle').click();
    await page.locator('#lev-new-title').fill('[ÖRNEK] Söyleşi');
    await page.locator('#lev-new-date').fill(day(3));
    await page.locator('#lev-new-from').fill('15:00');
    await page.locator('#lev-new-to').fill('14:00');
    await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
    await page.getByText('Bitiş saati başlangıçtan sonra olmalı.').waitFor();
    await page.locator('#lev-new-to').fill('16:30');
    await page.locator('#lev-new-cap').fill('0');
    await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
    await page.getByText('Kontenjanı 1 ile 2000 arasında').waitFor();
    await page.locator('#lev-new-cap').fill('40');
    await page.locator('#lev-new-max').fill('2');
    await page.getByRole('button', { name: 'Etkinliği kaydet' }).click();
    await page.getByText('Etkinlik kaydedildi').waitFor();
    const row = api.library.events.find((e) => e.title === '[ÖRNEK] Söyleşi')!;
    assert.equal(row.startsAt, `${day(3)}T15:00:00+03:00`);
    assert.equal(row.capacity, 40);
    assert.equal(row.maxSeatsPerRegistration, 2);
    assert.equal(row.waitlistCapacity, 10, 'API default when left blank');
    await page.getByRole('listitem').filter({ hasText: '[ÖRNEK] Söyleşi' }).waitFor();
  });

  test('detail: attendee list, capacity cannot go below seats given', async () => {
    await page.goto(`${panel.url}/library/events/lev-seed?unit=u-lib`);
    await page.getByRole('heading', { name: '[ÖRNEK] Masal saati', level: 2 }).waitFor();
    await page.getByText('Verilen yer 3 · Giriş yapan 0 · Bekleme listesinde 1 kişi').waitFor();
    await page.getByText('[ÖRNEK] Zeynep Bekler · 1 yer · Kod JK56LM').waitFor();
    // Counts per status come from the single-event read (K-117): people and seats are different numbers.
    const counts = page.getByRole('table', { name: 'Kayıt sayıları' });
    assert.deepEqual(await counts.locator('tbody tr').allInnerTexts(), ['Kayıtlı\t2\t3', 'Bekleme listesinde\t1\t1']);
    assert.equal(await page.getByText(/Gelme oranı/).count(), 0, 'no outcome yet');
    await page.getByRole('button', { name: 'Düzenle' }).click();
    await page.locator('#lev-ed-cap').fill('2');
    await page.getByRole('button', { name: 'Değişiklikleri kaydet' }).click();
    await page.getByText('verilmiş 3 yerin altına indirilemez').waitFor();
    await page.locator('#lev-ed-cap').fill('5');
    await page.getByRole('button', { name: 'Değişiklikleri kaydet' }).click();
    await page.getByText('Kontenjan 5 · Boş 2').waitFor();
    assert.equal(api.library.events.find((e) => e.id === 'lev-seed')!.capacity, 5);
  });

  test('door check-in: spoken code, waiting list and other QR kinds are refused', async () => {
    const field = page.getByLabel('Etkinlik bileti karekodu ya da kodu');
    await field.fill('JK56LM');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Bekleme listesindekiler giriş yapamaz').waitFor();
    await field.fill('KESTELIM:LIB:1:abc:ABC123');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Bu bir etkinlik bileti değil').waitFor();
    await field.fill('ab12 cd');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('[ÖRNEK] Ayşe Veli: giriş yapıldı (2 yer).').waitFor();
    assert.equal(api.library.registrations.find((r) => r.id === R1)!.status, 'ATTENDED');
    await page.getByText('Giriş yapan 2').waitFor();
    await field.fill('AB12CD');
    await page.getByRole('button', { name: 'Doğrula' }).click();
    await page.getByText('Bu bilet ile giriş zaten yapılmış.').waitFor();
  });

  test('cancel needs a reason and reports how many were notified', async () => {
    await page.getByRole('button', { name: 'Etkinliği iptal et' }).click();
    await page.getByRole('button', { name: 'İptali gönder' }).click();
    await page.getByText('İptal nedenini yazın').waitFor();
    await page.getByLabel('İptal nedeni').fill('[ÖRNEK] Elektrik kesintisi');
    await page.getByRole('button', { name: 'İptali gönder' }).click();
    await page.getByRole('button', { name: 'Evet, devam et' }).click();
    await page.getByText('Etkinlik iptal edildi; 2 kişiye bildirim gönderildi.').waitFor();
    await page.getByText('İptal nedeni: [ÖRNEK] Elektrik kesintisi').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Düzenle' }).count(), 0);
    await page.getByText('Etkinlik sona erdi ya da iptal edildi; giriş alınmaz.').waitFor();
  });

  test('an event older than the list opens by its link, with its own report (K-162)', async () => {
    await open();
    assert.equal(await page.getByRole('heading', { name: '[ÖRNEK] Eski söyleşi' }).count(), 0, 'the list stops at 30 days');
    await page.getByText('daha eski bir etkinliğin bağlantısı').waitFor();
    await page.goto(`${panel.url}/library/events/lev-old`);
    await page.getByRole('heading', { name: '[ÖRNEK] Eski söyleşi', level: 2 }).waitFor();
    const counts = page.getByRole('table', { name: 'Kayıt sayıları' });
    assert.deepEqual(await counts.locator('tbody th').allInnerTexts(), ['Geldi', 'Gelmedi', 'Vazgeçti']);
    await page.getByText('Gelme oranı: %75').waitFor();
    await page.getByText('Oluşturuldu: 01.10.2026').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Düzenle' }).count(), 0, 'a finished event is read-only');
    assert.equal(await page.getByRole('link', { name: 'Etkinliklere dön' }).getAttribute('href'), '/library/events?unit=u-lib', 'tabs follow the event’s library without ?unit=');
  });

  test('another library’s event is “not found”; an API error is shown, the tabs stay', async () => {
    await page.goto(`${panel.url}/library/events/lev-other?unit=u-lib`);
    await page.getByText('Etkinlik bulunamadı.').waitFor();
    assert.equal(await page.getByText('[ÖRNEK] Başka kütüphane').count(), 0);
    api.failEventDetail = true;
    await page.goto(`${panel.url}/library/events/lev-old`);
    await page.locator('main').getByRole('alert').waitFor();
    await page.getByRole('link', { name: 'Etkinliklere dön' }).waitFor();
    api.failEventDetail = false;
  });
});
