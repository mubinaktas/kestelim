# API

- Taban yol: `/api/v1` (sağlık uçları hariç: `/health`, `/health/ready`)
- Canlı dokümantasyon (production dışı): `http://localhost:3000/api/docs` (Swagger UI)
- Makine-okur sözleşme: `packages/api-contract/openapi.json` (`npm run openapi:export -w apps/api`)

## Hata formatı

Tüm hatalar aynı biçimde döner (CLAUDE.md §15):

```json
{ "code": "OTP_INVALID", "message": "Kod hatalı. ...", "requestId": "8f0c...", "details": { "attemptsLeft": 3 } }
```

İstemci `code` alanına göre davranır; `message` Türkçe yedek metindir. `requestId` aynı zamanda
`x-request-id` yanıt başlığında döner — destek taleplerinde bu numara istenir.

| code | HTTP | Ne zaman |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Gövde şemaya uymuyor / bilinmeyen alan |
| `PHONE_INVALID` | 400 | Türkiye cep numarası değil |
| `OTP_RATE_LIMITED` | 429 | Numara başına 5/saat veya IP başına 20/saat aşıldı |
| `OTP_INVALID` | 400 | Kod yanlış / kullanılmış / yok (`details.attemptsLeft`) |
| `OTP_EXPIRED` | 400 | 5 dakika doldu |
| `OTP_TOO_MANY_ATTEMPTS` | 429 | 5 hatalı deneme; yeni kod gerekir |
| `SMS_UNAVAILABLE` | 503 | Tüm SMS sağlayıcıları başarısız |
| `ACCOUNT_DISABLED` | 403 | Hesap askıya alınmış |
| `UNAUTHENTICATED` | 401 | Jeton yok / geçersiz / süresi dolmuş / yanlış oturum türü / hesap aktif değil |
| `FORBIDDEN` | 403 | Rol ya da birim kapsamı yetmiyor |
| `RATE_LIMITED` | 429 | Genel istek sınırı aşıldı |
| `INVALID_CREDENTIALS` | 401 | Panel: e-posta ya da parola hatalı (hangisi olduğu söylenmez) |
| `STAFF_ACCOUNT_LOCKED` | 423 | Panel: 5 hatalı denemeden sonra 15 dk kilit (`details.lockedUntil`) |
| `CHALLENGE_INVALID` | 401 | Panel: giriş adımı jetonu geçersiz/süresi dolmuş → baştan giriş |
| `TOTP_INVALID` | 401 | Panel: doğrulama/kurtarma kodu yanlış ya da kullanılmış |
| `TOTP_ALREADY_ENABLED` | 409 | Panel: 2FA zaten kurulu |
| `PASSWORD_POLICY` | 400 | Parola politikaya uymuyor (`details.violations`) |
| `EMAIL_TAKEN` | 409 | Bu e-postayla personel hesabı var |
| `KVKK_VERSION_MISMATCH` | 409 | Onaylanan aydınlatma metni sürümü güncel değil |
| `NEIGHBORHOOD_NOT_FOUND` | 400 | Mahalle bulunamadı |
| `SLOT_FULL` | 409 | Slot doldu |
| `SLOT_NOT_AVAILABLE` | 409 | Slot kapalı / geçmiş / rezervasyon ufku dışında |
| `APPOINTMENT_LIMIT` | 409 | Kullanıcı kuralı (`details.rule`: `maxActivePerService`, `maxActiveTotal`, `maxPerDay`) |
| `APPOINTMENT_BLOCKED` | 403 | Art arda "gelmedi" sonrası geçici kısıt (`details.until`) |
| `CANCEL_TOO_LATE` | 409 | İptal/değişiklik süresi geçti (`details.minutesBefore`) |
| `APPOINTMENT_NOT_ACTIVE` | 409 | Randevu zaten iptal/tamamlandı |
| `IDEMPOTENCY_KEY_REQUIRED` | 400 | `Idempotency-Key` başlığı yok/geçersiz |
| `IDEMPOTENCY_KEY_REUSED` | 422 | Aynı anahtar başka slot için kullanıldı |
| `INVALID_DATE_RANGE` | 400 | Slot sorgusu tarih aralığı hatalı (en çok 31 gün) |
| `CHECKIN_CODE_MISMATCH` | 400 | Panel: QR/kod randevuyla eşleşmiyor |
| `CHECKIN_WRONG_DAY` | 409 | Panel: randevu bugün için değil |
| `NO_SHOW_TOO_EARLY` | 409 | Panel: saat gelmeden "gelmedi" işaretlenemez |
| `UNIT_NAME_TAKEN` | 409 | Panel: aynı adla birim/hizmet var |
| `INVALID_TEMPLATE` / `INVALID_BOOKING_RULES` | 400 | Panel: şablon ya da kural geçersiz |
| `LIBRARY_WINDOW_INVALID` | 400 | Kütüphane: saat aralığı kurallara uymuyor (`details.problem`) |
| `LIBRARY_DAY_NOT_OPEN` | 409 | Kütüphane: gün henüz açılmadı / geçmiş saat |
| `LIBRARY_RESOURCE_TAKEN` · `LIBRARY_NO_FREE_RESOURCE` | 409 | Kütüphane: masa dolu / uygun boş masa yok |
| `LIBRARY_DAILY_LIMIT` · `LIBRARY_OVERLAP` | 409 | Kütüphane: günlük süre doldu / aynı saatte başka rezervasyon |
| `LIBRARY_BLOCKED` | 403 | Kütüphane: art arda gelmeme kısıtı |
| `LIBRARY_CHECKIN_WINDOW` | 409 | Kütüphane: check-in penceresi dışında |
| `REFRESH_INVALID` | 401 | Yenileme jetonu geçersiz/süresi dolmuş |
| `REFRESH_REUSED` | 401 | Döndürülmüş jeton tekrar kullanıldı → tüm oturum ailesi iptal |

## Yetkilendirme (geliştiriciler için, K-026)

```ts
import { CitizenAuth, CurrentPrincipal, StaffAuth, assertOwner, assertUnitAccess, unitFilter, Principal } from '../authz';
import { Audit } from '../audit/audit.interceptor';

@Get('appointments/mine') @CitizenAuth()                       // mobil: SMS OTP jetonu
mine(@CurrentPrincipal() p: Principal) { … }

@Get('admin/units/:unitId/appointments')                        // panel: parola + TOTP jetonu
@StaffAuth(['STAFF', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'], { unitParam: 'unitId' })
day(…) { … }

@Post('admin/complaints/:id/assign') @StaffAuth(['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'])
@Audit({ action: 'COMPLAINT_ASSIGNED', entity: 'complaint', idParam: 'id' })
assign(@CurrentPrincipal() p: Principal, …) { const c = load(id); assertUnitAccess(p, c.unitId); … }
```

- Dekoratörsüz uç **herkese açıktır** (eczane, pazar, duyuru gibi). `/admin/*` altındaki her uç `@StaffAuth` taşımalı.
- Başkasının kaydı → `assertOwner` / `assertUnitAccess` → **404** (403 değil). Listelerde `unitFilter(p)`: `null` = tüm birimler.
- Panel yazma uçlarına `@Audit(...)` ekleyin; gövde gizli alanlardan arındırılarak `audit_logs`'a yazılır.

## Mevcut uç noktalar (Faz 0)

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/health` | Canlılık |
| GET | `/health/ready` | Veritabanı erişimi (503 = erişilemiyor) |
| POST | `/api/v1/auth/otp/request` | `{ phone }` → 202 `{ phone, expiresInSeconds }` |
| POST | `/api/v1/auth/otp/verify` | `{ phone, code, device }` → 200 jetonlar + `user` |
| POST | `/api/v1/auth/refresh` | `{ refreshToken }` → 200 yeni jeton çifti |
| POST | `/api/v1/auth/logout` | `{ refreshToken }` → 204 |

### İstemci kuralı: yenileme tek seferde bir tane
Aynı yenileme jetonu iki kez gönderilirse ikinci istek "çalıntı jeton" sayılır ve oturum kapanır.
Mobil uygulamada (Ktor, Android + iOS ortak kod) yenileme tek bir `Mutex` arkasında yapılmalı: aynı anda tek yenileme isteği uçar, diğer istekler sonucunu bekler.

## Vatandaş hesabı (Faz 1, `CitizenAuth`)

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/me` | Profil + KVKK durumu (`kvkk.consentRequired`) + bildirim tercihleri |
| PATCH | `/api/v1/me` | `{ fullName?, neighborhoodId? (null = temizle) }` |
| POST | `/api/v1/me/kvkk-consent` | `{ version }` — uygulamanın gösterdiği metin sürümü; güncel değilse 409 `KVKK_VERSION_MISMATCH` (`details.currentVersion`) |
| GET / PUT | `/api/v1/me/notification-settings` | 7 konu (boolean, PUT'ta hepsi zorunlu); `emergency` her zaman `true` (K-029) |
| POST | `/api/v1/devices` | `{ installationId, platform, fcmToken?, appVersion?, model? }` — push jetonu başka hesaptaysa oradan alınır |
| GET | `/api/v1/me/export` | KVKK "Verilerimi indir" (JSON) |
| DELETE | `/api/v1/me` | "Hesabımı sil" → 204; tüm oturumlar kapanır, 30 gün sonra anonimleştirme (K-028) |

Giriş yanıtındaki `user.kvkkConsentRequired`, kullanıcı *güncel* sürümü (`KVKK_NOTICE_VERSION`) onaylayana kadar `true` döner.

## Panel girişi (Faz 1, K-030)

| Yöntem | Yol | Açıklama |
|---|---|---|
| POST | `/api/v1/admin/auth/login` | `{ email, password }` → `{ next: TOTP_SETUP \| TOTP_VERIFY, challengeToken }` |
| POST | `/api/v1/admin/auth/totp/setup` | `{ challengeToken }` → `{ secret, otpauthUrl }` (QR olarak gösterin) |
| POST | `/api/v1/admin/auth/totp/activate` | `{ challengeToken, code }` → jetonlar + `recoveryCodes` (bir kez) |
| POST | `/api/v1/admin/auth/totp/verify` | `{ challengeToken, code }` ya da `{ challengeToken, recoveryCode }` → jetonlar |
| POST | `/api/v1/admin/auth/refresh` · `/logout` | `{ refreshToken }` (yalnızca personel jetonları) |
| GET | `/api/v1/admin/auth/me` | `StaffAuth` — e-posta, rol, birimler, kalan kurtarma kodu |
| POST | `/api/v1/admin/auth/password` | `StaffAuth` — `{ currentPassword, newPassword }` → 204, tüm panel oturumları kapanır |
| POST | `/api/v1/admin/auth/totp/recovery-codes` | `StaffAuth` — `{ code }` → yeni 10 kod (eskiler geçersiz) |

## Panelden nöbetçi eczane düzeltme (Faz 1, K-050)

`StaffAuth` — CONTENT_EDITOR, ADMIN, SUPER_ADMIN. Saatler açık saat dilimiyle (`2026-12-08T18:30:00+03:00`). Her değişiklik denetim kaydıyla birlikte yazılır.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/admin/pharmacies?q=` | Tüm eczaneler (gizliler dahil); `sourceManaged` kaynaktan gelenleri işaretler |
| POST | `/api/v1/admin/pharmacies` | Kaynakta olmayan eczane ekler: `{ name, address, addressNote?, phones[], lat?, lng? }` |
| PATCH | `/api/v1/admin/pharmacies/{id}` | Elle eklenen eczaneyi düzenler; kaynaktan gelende yalnızca `{ active }` (`PHARMACY_SOURCE_MANAGED`) |
| GET | `/api/v1/admin/pharmacy-shifts?date=YYYY-MM-DD` | O gün (İstanbul) başlayan nöbetler, `source`: `SCRAPER` / `MANUAL` |
| POST | `/api/v1/admin/pharmacy-shifts` | `{ pharmacyId, startsAt, endsAt }`; aynı başlangıçtaki kaynak nöbetini devralır, elle girilmiş varsa `SHIFT_CONFLICT` |
| PATCH | `/api/v1/admin/pharmacy-shifts/{id}` | Yalnızca elle girilmiş nöbet (`SHIFT_NOT_MANUAL`); en çok 48 saat (`SHIFT_INVALID`) |
| DELETE | `/api/v1/admin/pharmacy-shifts/{id}` | Yalnızca elle girilmiş nöbet → 204 |

## Uygulama yapılandırması (`GET /api/v1/app-config`)

Girişsiz; uygulama her açılışta çağırır. İsteğe bağlı `?platform=ANDROID|IOS&version=0.1.0` (ikisi birlikte).
`Cache-Control: public, max-age=60` (bakım modu en geç ~1 dakikada yayılır). Ayrıntı: KARARLAR K-040.

```json
{
  "versions": { "android": { "min": "0.1.0", "latest": "0.2.0" }, "ios": { "min": null, "latest": null } },
  "maintenance": { "enabled": false, "message": null },
  "features": { "library_booking": false },
  "client": { "platform": "ANDROID", "version": "0.1.5", "updateRequired": false, "updateAvailable": true },
  "serverTime": "2026-12-07T09:00:00.000Z"
}
```
## Randevu (Faz 2, K-031)

| Yöntem | Yol | Erişim | Açıklama |
|---|---|---|---|
| GET | `/api/v1/units` | herkese açık | Aktif birimler (önbellek 5 dk) |
| GET | `/api/v1/units/{id}/services` | herkese açık | Birimin hizmetleri, gerekli belgeler |
| GET | `/api/v1/services/{id}` | herkese açık | Hizmet + birim adresi |
| GET | `/api/v1/services/{id}/slots?from=&to=` | herkese açık | Yerel tarih (YYYY-MM-DD), en çok 31 gün; `state`: AVAILABLE / FULL / CLOSED / PAST |
| POST | `/api/v1/appointments` | vatandaş | `{ slotId, note? }` + **`Idempotency-Key`** → 201 (tekrar: 200 + `Idempotent-Replayed: true`) |
| GET | `/api/v1/appointments/mine?scope=upcoming\|past` | vatandaş | |
| GET | `/api/v1/appointments/{id}` | sahibi | Kod, `qrPayload`, adres, `changeable`/`changeableUntil` |
| POST | `/api/v1/appointments/{id}/cancel` | sahibi | `{ reason? }` |
| POST | `/api/v1/appointments/{id}/reschedule` | sahibi | `{ slotId }` + `Idempotency-Key` — atomik taşıma |
| GET | `/api/v1/appointments/{id}/calendar.ics` | sahibi | "Takvime ekle" (2 saat önce alarm) |

Başkasının randevusu her uçta **404** döner (IDOR testi: `appointments.int.spec.ts`).

## Randevu — panel (Faz 2, `StaffAuth`)

| Yöntem | Yol | Roller | Açıklama |
|---|---|---|---|
| GET | `/api/v1/admin/units` | masa rolleri | Kapsamdaki birimler |
| POST · PATCH | `/api/v1/admin/units` · `/units/{unitId}` | ADMIN, SUPER_ADMIN | Birim ekle/düzenle (`source` zorunlu değil ama önerilir, §0.2) |
| GET · POST | `/api/v1/admin/units/{unitId}/services` | masa / UNIT_MANAGER+ | Hizmetler; `bookingRules` K-031 |
| PATCH | `/api/v1/admin/services/{id}` | UNIT_MANAGER+ | |
| PUT | `/api/v1/admin/services/{id}/templates` | UNIT_MANAGER+ | Haftalık şablonu değiştir (mevcut slotlara dokunmaz) |
| POST | `/api/v1/admin/services/{id}/slots/generate` | UNIT_MANAGER+ | `{ days? }` → `{ created }` |
| GET | `/api/v1/admin/units/{unitId}/appointments?date=` | masa rolleri | Günlük liste (ad, telefon, kod, durum) |
| POST | `/api/v1/admin/appointments/check-in` | masa rolleri | `{ qrPayload }` ya da `{ appointmentId, code }` → COMPLETED (yalnızca randevu günü) |
| POST | `/api/v1/admin/appointments/{id}/no-show` | masa rolleri | Başlangıçtan sonra |
| POST | `/api/v1/admin/appointments/{id}/cancel` | masa rolleri | `{ reason }` → vatandaşa push |
| POST | `/api/v1/admin/slot-exceptions` | UNIT_MANAGER+ | Tatil/izin: slotlar kapanır, randevular iptal, herkese push |
| POST | `/api/v1/admin/appointments` | masa rolleri | Telefonla randevu `{ phone, fullName?, slotId }` + `Idempotency-Key` (K-032) |

Masa rolleri: STAFF, UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN — hepsi birim kapsamıyla (K-026). Tüm yazma uçları `audit_logs`'a yazılır.

## Kütüphane (Faz 2, §6.3.1, K-033)

| Yöntem | Yol | Erişim | Açıklama |
|---|---|---|---|
| GET | `/api/v1/library/units/{unitId}/resources` | herkese açık | Masalar/odalar + koltuk haritası koordinatları |
| GET | `/api/v1/library/units/{unitId}/availability?date=&startMinute=&endMinute=` | herkese açık | Pencere için boş/dolu |
| GET | `/api/v1/library/units/{unitId}/occupancy` | herkese açık | Ana sayfa kartı: dolu/toplam masa |
| POST | `/api/v1/library/reservations` | vatandaş | `{ resourceId? \| unitId, date, startMinute, endMinute, features?, zone? }` + `Idempotency-Key`; `resourceId` yoksa en uygun boş masa |
| GET | `/api/v1/library/reservations/mine` · `/{id}` | sahibi | `qrPayload` içerir |
| POST | `/api/v1/library/reservations/{id}/release` | sahibi | Başlamadan: iptal; başladıktan sonra: kalan süreyi bırak |
| POST | `/api/v1/admin/library/check-in` | LIBRARY_STAFF+ | `{ qrPayload }` (−5/+15 dk) |
| GET | `/api/v1/admin/library/units/{unitId}/reservations?date=` | LIBRARY_STAFF+ | Günlük liste |
| GET · PUT | `/api/v1/admin/library/units/{unitId}/rules` | LIBRARY_STAFF+ | Kurallar, sınav dönemleri |
| GET · POST | `/api/v1/admin/library/units/{unitId}/resources` | LIBRARY_STAFF+ | Toplu masa/oda ekleme |
| PATCH | `/api/v1/admin/library/resources/{id}` | LIBRARY_STAFF+ | |

