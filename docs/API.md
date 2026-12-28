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
| `RATE_LIMITED` | 429 | Panel girişi: IP başına 15 dk'da 30 giriş isteği aşıldı (genel IP sınırı yok, K-125); hesap başına sınırlı vatandaş uçları (K-171): `Retry-After` başlığı + `details.retryAfterSeconds` |
| `INVALID_CREDENTIALS` | 401 | Panel: e-posta ya da parola hatalı (hangisi olduğu söylenmez) |
| `STAFF_ACCOUNT_LOCKED` | 423 | Panel: 5 hatalı denemeden sonra 15 dk kilit (`details.lockedUntil`) |
| `PASSWORD_CHANGE_REQUIRED` | 403 | Panel: yönetici geçici parola verdi; önce `POST /admin/auth/password` (yalnızca o ve `GET /admin/auth/me` açık, K-170) |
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
| POST | `/api/v1/auth/logout-all` | Vatandaş jetonuyla → 204; tüm cihazlardaki oturumlar kapanır (K-034) |

## Yerel bilgi uçları (Faz 1, girişsiz)
Hepsi herkese açık ve önbelleğe alınabilir (`Cache-Control` + ETag; tekrar istekte `If-None-Match` ile 304). Ayrıntı: KARARLAR K-051, K-052.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/home?neighborhoodId=` | Ana sayfa özeti: bugün pazar, nöbetçi eczaneler, en çok 3 duyuru, galeri. Bozulan bölüm `null` + `unavailable` listesinde |
| GET | `/api/v1/markets/today` | Bugün kurulan pazarlar, `openNow`; iptal/taşınma `status` + `note` ile. `configured: false` = takvim henüz girilmedi |
| GET | `/api/v1/markets/schedule?from=&to=` | Gün gün takvim (varsayılan 7 gün, en çok 31). Tarihler İstanbul günü, `YYYY-MM-DD` |
| GET | `/api/v1/announcements?neighborhoodId=&limit=&offset=` | Yayındaki duyurular; acil ve kesinti önce. `limit` 1–50 |
| GET | `/api/v1/announcements/{id}` | Tek duyuru (bitmişse `active: false`) |
| GET | `/api/v1/emergency-contacts` | Acil ve önemli numaralar, kaynak + son kontrol tarihiyle |
| GET | `/api/v1/neighborhoods` | Mahalleler ve muhtar bilgisi (Türkçe alfabe sırası) |
| GET | `/api/v1/gallery` | Manzara fotoğrafları; fotoğrafçı ve lisans her zaman var, `url` medya adresi ayarlanınca dolar |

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
| GET | `/api/v1/me/export` | KVKK "Verilerimi indir" (JSON; randevular, kütüphane, şikayetler ve destekler dahil — K-049) |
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

Oturum kuralları (K-170): parola değişimi, yönetici parola sıfırlaması ya da 2FA sıfırlamasından **önce** verilmiş personel erişim jetonu hemen
`401 UNAUTHENTICATED` alır (15 dk beklemez). Geçici parolayla giren personel parolasını değiştirene kadar yalnızca `me` ve `password` uçlarını
kullanabilir; diğer `/admin` uçları `403 PASSWORD_CHANGE_REQUIRED`. Kilitli hesap (423) TOTP kurulumu, parola değişimi ve kurtarma kodu yenilemede de reddedilir.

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

## Panel içerik yönetimi (Faz 1, K-080)

`StaffAuth` — **CONTENT_EDITOR, ADMIN, SUPER_ADMIN** (birim kapsamı yok; içerik ilçe geneli). Her yazma, değişen alanların önce/sonra
hâliyle `audit_logs` satırıyla **aynı işlemde** yazılır. Yazmadan sonra ilgili okuma uçlarının önbelleği geçersiz kılınır
(`ContentCacheInvalidator`; sunucuda kopya yok, CDN temizleme adaptörü barındırma seçilince — K-080). Listeler `Cache-Control: no-store`.
Tarih: `YYYY-MM-DD` (İstanbul günü); saat: `HH:MM` (`24:00` = gün sonu); an: açık saat dilimli ISO (`2026-12-08T09:00:00+03:00`).
Kaynak zorunlu alanlar: `source` (metin) + `sourceCheckedOn` (gelecekte olamaz).

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/admin/markets` | Tüm pazarlar (pasifler dahil) + haftalık kurallar + son 7 günden itibaren istisnalar |
| GET | `/api/v1/admin/markets/{id}` | Tek pazar, aynı biçim |
| POST | `/api/v1/admin/markets` | `{ name, address, neighborhoodId?, lat?, lng?, description?, transportInfo?, source, sourceCheckedOn }` |
| PATCH | `/api/v1/admin/markets/{id}` | Aynı alanlar + `{ active }` (pasif = listeden kalkar, silinmez) |
| POST | `/api/v1/admin/markets/{id}/schedule` | Haftalık kural `{ weekday (0=Pzt…6=Paz), opensAt, closesAt, activeFrom, activeTo? }`; aynı gün + aynı `activeFrom` → `MARKET_RULE_EXISTS` |
| PATCH / DELETE | `/api/v1/admin/market-schedules/{id}` | Kuralı düzeltir / siler (204) |
| POST | `/api/v1/admin/markets/{id}/exceptions` | `{ date, type: CANCELLED\|MOVED\|TIME_CHANGED, note, movedAddress?, movedLat?, movedLng?, newOpensAt?, newClosesAt? }`; MOVED adres, TIME_CHANGED iki saat ister; fazlası saklanmaz. Aynı gün → `MARKET_EXCEPTION_EXISTS`. Tarih −31…+366 gün |
| PATCH / DELETE | `/api/v1/admin/market-exceptions/{id}` | İstisnayı düzeltir / siler (204) |
| GET | `/api/v1/admin/announcements?type=&page=&pageSize=` | Silinmemiş tüm duyurular; `state`: `SCHEDULED` / `LIVE` / `ENDED` |
| GET | `/api/v1/admin/announcements/{id}` | Tek duyuru |
| POST | `/api/v1/admin/announcements` | `{ title, body, type: ANNOUNCEMENT\|OUTAGE\|EVENT\|EMERGENCY, publishStartAt, publishEndAt?, targetNeighborhoodIds? (boş = tüm ilçe), requestPush? }`; bitiş başlangıçtan sonra, en çok 1 yıl (`DATE_RANGE_INVALID`) |
| PATCH | `/api/v1/admin/announcements/{id}` | Aynı alanlar; `requestPush: false` gönderilmemiş bildirimi geri çeker, gönderilmişse `ANNOUNCEMENT_PUSH_SENT` |
| DELETE | `/api/v1/admin/announcements/{id}` | Yumuşak silme (204); vatandaş tarafında 404 |
| GET / POST | `/api/v1/admin/emergency-contacts` | `{ name, number, category, sortOrder?, source, sourceCheckedOn }` |
| PATCH / DELETE | `/api/v1/admin/emergency-contacts/{id}` | Numara değişirse yeni `sourceCheckedOn` zorunlu |
| GET / POST | `/api/v1/admin/neighborhoods` | `{ name, muhtarName?, muhtarPhone?, muhtarAddress?, lat?, lng?, source, sourceCheckedOn }`; aynı ad → `NEIGHBORHOOD_NAME_TAKEN` |
| PATCH | `/api/v1/admin/neighborhoods/{id}` | Muhtar bilgisi değişirse yeni `sourceCheckedOn` zorunlu. Silme yok (kullanıcılar bağlı) |
| GET | `/api/v1/admin/gallery` | Tüm fotoğraflar (pasifler dahil), `previewUrl` 10 dk'lık imzalı bağlantı |
| POST | `/api/v1/admin/gallery` | `multipart/form-data`: `photo` (JPEG/PNG/WebP ≤ 8 MB, EXIF/GPS silinir) + `title, photographer, license, licenseNote?, sourceUrl?, locationName?, sortOrder?, lat?, lng?`. `MUNICIPALITY_PERMISSION`/`CONTEST_CONSENT` → `licenseNote` (izin kaydı) zorunlu; `CC0`/`CC_BY`/`CC_BY_SA` → `sourceUrl` zorunlu |
| PATCH | `/api/v1/admin/gallery/{id}` | JSON: aynı metin alanları + `{ active }` |
| DELETE | `/api/v1/admin/gallery/{id}` | Kaydı ve dosyayı siler (ör. izin geri çekildi); denetim kaydı kalır |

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

## Panel gösterge özeti (K-035, `StaffAuth`)

| Yöntem | Yol | Roller | Açıklama |
|---|---|---|---|
| GET | `/api/v1/admin/dashboard/summary?date=` | STAFF, UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN | Günün randevuları, gelen/açık/SLA aşan/moderasyon bekleyen şikayetler, 30 günlük memnuniyet ortalaması; birim kapsamlı |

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

## Ziyaret memnuniyeti ve memnuniyet eğilimi (K-115)
Dal: `feat/api-faz5-satisfaction-trend`. Yalnız puan (1–5), yorum alanı yok (KVKK: serbest metin denetim ve saklama ister).

| Yöntem | Yol | Açıklama |
|---|---|---|
| POST | `/api/v1/appointments/{id}/rate` | `CitizenAuth`, `{ score: 1–5 }` → 200 `{ id, score, ratedAt }`. Yalnız `COMPLETED`, slot bitiminden sonra 14 gün, bir kez (eşzamanlı dokunuşta tek kayıt). 409 `RATING_NOT_ALLOWED` / `RATING_ALREADY_GIVEN`; başkasının randevusu 404; fazladan alan 400 |
| POST | `/api/v1/library/reservations/{id}/rate` | Aynı kurallar; `COMPLETED` ya da `CHECKED_IN` ve blok bitmiş olmalı (gelmedi/iptal 409) |
| GET | `/api/v1/admin/satisfaction/trend?period=week\|month&count=1–24&unitId=` | `UNIT_MANAGER`, `LIBRARY_STAFF` (kendi birimleri), `ADMIN`, `SUPER_ADMIN`. `{ period, unitId, periods: [{ from, to, complaints, appointments, library }], byUnit: [{ unitId, unitName, complaints, appointments, library }], byCategory: [{ categoryId, categoryName, count, avg }] }`; her puan `{ count, avg }` (avg 2 basamak, puan yoksa null). Dönemler İstanbul takvimiyle (hafta pazartesi), en eskiden bugüne; şikayet puanı kapanış zamanına, randevu/kütüphane puanı verildiği zamana göre sayılır. Başka birim 404. Denetim: `SATISFACTION_TREND_VIEWED` |

`GET /me/export`: `appointments[].satisfactionScore`, `libraryReservations[].satisfactionScore`.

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
| GET | `/api/v1/admin/library/events/{id}` | LIBRARY_STAFF+ (kendi kütüphanesi) | K-117: tek etkinlik (listenin 30 günlük sınırı yok): etkinlik alanları + `status, cancelReason, createdAt, updatedAt, registrationsByStatus: { REGISTERED: { registrations, seats }, WAITLISTED: …, … }`; kişi bilgisi yok (o `…/events/{id}/registrations`'ta). Başka kütüphane 404 |

## Şikayet / talep (Faz 3 — çekirdek)

Ayrıntılı kurallar: KARARLAR K-041. Vatandaş uçları `CitizenAuth` ister; başkasının kaydı her zaman 404.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/complaint-categories` | Girişsiz. Konular + `redirect` (başka kurum) + `emergencyNotice` (112) |
| POST | `/api/v1/complaints` | `Idempotency-Key` başlığı zorunlu. 201 yeni, 200 aynı anahtarla tekrar. JSON ya da çok parçalı form (`photos` ≤5); yanıtta `photoUploadFailed` |
| GET | `/api/v1/complaints/mine?page=&pageSize=` | Bildirimlerim, yeniden eskiye |
| GET | `/api/v1/complaints/{trackingNo}` | Ayrıntı + zaman çizelgesi + `actions` (canComment/canRate/canReopen) |
| POST | `/api/v1/complaints/{id}/comments` | `{ text }` ek bilgi |
| POST | `/api/v1/complaints/{id}/rate` | `{ score: 1-5, note? }` yalnızca `RESOLVED`; bildirimi kapatır |
| POST | `/api/v1/complaints/{id}/reopen` | `{ reason }` yalnızca `RESOLVED`, 14 gün içinde, en çok 3 kez |
| POST | `/api/v1/complaints/{id}/photos` | Çok parçalı `photos` (JPEG/PNG/WebP, ≤8 MB, bildirim başına ≤5); EXIF/GPS sunucuda silinir (K-046) |

Fotoğraf görünümü: `url` (10 dk imzalı), `thumbUrl` (320 px JPEG; işlenene kadar ve WebP'de `null` → `url` kullanın), `scanStatus`: `PENDING` (sırada), `CLEAN`, `UNSCANNED` (tarayıcı yok — temiz **değil**), `FAILED` (5 denemede taranamadı). `INFECTED` olanlar listelenmez, dosyası silinir (K-081).

**Bildirimler (K-082):** her durum değişikliği, belediye yanıtı ve birleştirme vatandaşa push olarak gider (`complaintUpdates` tercihi; veri:
`{ type: "complaint", id, trackingNo }`, şikayet metni asla). Ayrıca uygulama içi işaret: `GET /complaints/mine` öğelerinde `hasUpdate: true`;
ayrıntı (`GET /complaints/{trackingNo}`) açılınca sıfırlanır. Push tercihi kapalı olsa da işaret konur.
| POST | `/api/v1/complaints/guest` | **Üyeliksiz** (K-279). `X-Report-Key` (UUID) zorunlu: aynı anahtar aynı başvurudur. Çok parçalı form: `topic` (konu adı; yoksa “Diğer”), `text`, `name`, isteğe bağlı `phone`, `neighborhood`, `addressText`, `lat`+`lng`, `files` ≤5 (JPEG/PNG/WebP, MP4/MOV; istek toplam 20 MB). 201 yeni, 200 yineleme. Sınır: telefon başına günde 10, adres başına saatte 40 |
| GET | `/api/v1/complaints/guest` | `X-Report-Key` ile durum, yanıtlar ve dosyalar; yorum, puan ve yeniden açma üyelik ister. Yalnız takip numarasıyla açılmaz |
| POST | `/api/v1/complaints/precheck` | `{ title, description }` → `{ flagged, reasons, messages }` (kaydetmez; K-042) |
| GET | `/api/v1/complaints/similar?categoryId=&lat=&lng=` | 150 m / 14 gün içindeki benzer açık bildirimler, kişisel bilgisiz (K-043) |
| POST | `/api/v1/complaints/{id}/support` | "Ben de yaşıyorum" → `{ supportCount, alreadySupported }` |

| code | HTTP | Ne zaman |
|---|---|---|
| `IDEMPOTENCY_KEY_REQUIRED` | 400 | Başlık yok / biçimi yanlış |
| `COMPLAINT_CATEGORY_INVALID` | 400 | Konu yok ya da pasif |
| `COMPLAINT_CATEGORY_REDIRECTED` | 422 | Konu başka kurumun; `details: { agency, phone, note }` |
| `COMPLAINT_RATE_LIMITED` | 429 | 24 saatte 10 bildirim aşıldı |
| `COMPLAINT_STATE_INVALID` | 409 | Bu durumda yapılamaz / aynı anda başka bir değişiklik oldu |
| `COMPLAINT_REOPEN_EXPIRED` | 409 | Çözümün üzerinden 14 gün geçti |
| `COMPLAINT_REOPEN_LIMIT` | 409 | 3 kez yeniden açıldı |

### Panel uçları (`/api/v1/admin/complaints`, personel jetonu; K-044)

| Yöntem | Yol | Kim | Açıklama |
|---|---|---|---|
| GET | `/admin/complaints?moderation=&status=&categoryId=&neighborhoodId=&priority=&slaBreached=&q=&page=&pageSize=` | STAFF+ | Gelen kutusu, SLA'sı en yakın önce; `moderation=FLAGGED` moderasyon kuyruğu (müdür+) |
| POST | `/admin/complaints` | STAFF+ | Vatandaş adına giriş: `{ channel: PHONE\|WALK_IN, categoryId, title, description, contactName?, contactPhone?, … }`, Idempotency-Key zorunlu (K-048) |
| GET | `/admin/complaints/{id}` | STAFF+ | Tüm zaman çizelgesi (iç notlar dahil) + vatandaş iletişimi; denetim kaydına yazılır |
| POST | `/admin/complaints/{id}/assign` | STAFF+ (başka birime: müdür+) | `{ unitId?, assigneeId? }` |
| POST | `/admin/complaints/{id}/status` | STAFF+ | `{ to, message? }` — RESOLVED/REJECTED için `message` zorunlu |
| POST | `/admin/complaints/{id}/replies` | STAFF+ | `{ text }` vatandaşa yanıt |
| POST | `/admin/complaints/{id}/notes` | STAFF+ | `{ text }` iç not |
| POST | `/admin/complaints/{id}/photos?kind=BEFORE\|AFTER` | STAFF+ | Çözüm öncesi/sonrası fotoğraf (vatandaşa görünür) |
| POST | `/admin/complaints/{id}/priority` | müdür+ | `{ priority }` |
| POST | `/admin/complaints/{id}/moderation` | müdür+ | `{ decision: APPROVE\|HIDE, message? }` |
| POST | `/admin/complaints/{id}/merge` | müdür+ | `{ intoId }` yinelenen bildirimi birleştir |

| GET | `/admin/complaint-reply-templates?categoryId=` | STAFF+ | Yanıt şablonları (birimim + ortak) |
| POST | `/admin/complaint-reply-templates` | müdür+ | `{ title, body, unitId?, categoryId? }` (ortak şablon: ADMIN) |
| PATCH | `/admin/complaint-reply-templates/{id}` | müdür+ | Düzenle / `active: false` ile arşivle |

| GET | `/admin/complaint-reports/summary?from=&to=` | STAFF+ | Dağılımlar, çözüm süresi, SLA uyumu, memnuniyet (K-047) |
| GET | `/admin/complaint-reports/export.csv?from=&to=` | STAFF+ | Excel uyumlu CSV; metin ve kişisel veri yok; denetim kaydına yazılır |

Yeni hata kodları: `DATE_RANGE_INVALID` (400), `COMPLAINT_ASSIGNEE_INVALID` (400), `COMPLAINT_MESSAGE_REQUIRED` (400), `MEDIA_TYPE_UNSUPPORTED` (415),
`MEDIA_TOO_LARGE` (413), `MEDIA_LIMIT_REACHED` (409), `MEDIA_UNAVAILABLE` (503).

SLA taraması (K-045): `npm run complaints:sweep -w apps/api` — yükseltme (müdür → yönetim) ve 14 günlük otomatik kapanış.

## Etkinlikler (Faz 4, §6.7, K-083)
Konser, şenlik, kültür-sanat, spor etkinlikleri. Kütüphane etkinlikleri ayrıdır (K-037). Dal: `feat/faz4-events`.

**Herkese açık** (`Cache-Control: public, max-age=300`):

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/events?category=&from=&to=&neighborhoodId=&limit=&offset=` | Yayındaki, sona ermemiş etkinlikler (başlangıca göre). `from`/`to` İstanbul günü `YYYY-MM-DD`, aralık en çok 366 gün; `from` yoksa "şu an". İptaller `status: CANCELLED` + `cancelReason` ile listede kalır. Yanıt `{ at, total, items: EventDto[] }` |
| GET | `/api/v1/events/{id}` | Tek etkinlik (bitmiş olsa da) |
| GET | `/api/v1/events/{id}/calendar.ics` | Takvime ekle; iptalde `STATUS:CANCELLED` |

`EventDto`: `id, title, description, category, venueName, address, lat, lng, neighborhood {id,name}|null, startsAt, endsAt|null (boşsa 3 saat), organizer, isFree, priceNote, contactPhone, externalUrl, status (UPCOMING|ONGOING|ENDED|CANCELLED), cancelReason`.
`category`: `CONCERT, FESTIVAL, CULTURE_ART, THEATRE_CINEMA, SPORTS, CHILDREN, EDUCATION, RELIGIOUS_NATIONAL_DAY, OTHER`.

**Vatandaş hatırlatması** (`CitizenAuth`, `no-store`):

| Yöntem | Yol | Açıklama |
|---|---|---|
| PUT | `/api/v1/events/{id}/reminder` | Gövde `{ minutesBefore?: 60 \| 180 \| 1440 }` (varsayılan 1440). Yanıt `{ eventId, minutesBefore, remindAt, sentAt, event }`. Süre geçmişse 409 `EVENT_REMINDER_TOO_LATE`; iptal/başlamışsa 409 `EVENT_NOT_ACTIVE` |
| DELETE | `/api/v1/events/{id}/reminder` | 204 |
| GET | `/api/v1/me/event-reminders` | Bitmemiş etkinliklerdeki hatırlatmalarım (iptaller görünür) |

**Panel** (`/api/v1/admin/events`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN, `no-store`):

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/admin/events?q=&state=DRAFT\|PUBLISHED\|CANCELLED\|ENDED&limit=&offset=` | `{ total, items: AdminEventDto[] }`; `AdminEventDto` = `EventDto` + `source, publishedAt, cancelledAt, pendingReminders, createdAt, updatedAt` |
| GET | `/admin/events/{id}` | |
| POST | `/admin/events` | Zorunlu: `title, description, category, venueName, startsAt, organizer, source`. İsteğe bağlı: `address, lat, lng, neighborhoodId, endsAt, isFree, priceNote` (ücretliyse zorunlu), `contactPhone, externalUrl, published` |
| PATCH | `/admin/events/{id}` | Aynı alanlar, hepsi isteğe bağlı. Saat/yer değişirse hatırlatma kuranlara bildirim gider. `published: false` yayındakine 409 `EVENT_PUBLISHED` |
| POST | `/admin/events/{id}/cancel` | `{ reason }`; hatırlatma kuranlara iptal bildirimi |
| DELETE | `/admin/events/{id}` | Taslak, iptal ya da bitmiş etkinlik (yumuşak silme); yayındaki için 409 `EVENT_PUBLISHED` |

Her yazma `audit_logs`'a aynı işlemde yazılır (`EVENT_CREATED/UPDATED/PUBLISHED/CANCELLED/DELETED`). Yeni hata kodları: `EVENT_NOT_ACTIVE` (409),
`EVENT_REMINDER_TOO_LATE` (409), `EVENT_PUBLISHED` (409).

## Harita ve önemli yerler (Faz 4, §6.7, K-084)
Dal: `feat/faz4-poi` (`feat/faz4-events` üstüne).

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/poi?category=PARK,PHARMACY&neighborhoodId=` | Herkese açık, `max-age=300`. `{ configured, items: MapItemDto[] }`. `configured: false` = önemli yerler henüz girilmedi (`TODO(VERİ)`); koordinatı olan eczaneler ve pazar yerleri yine gelir |
| GET | `/api/v1/poi/{id}` | Yalnızca `kind: POI` kayıtları (eczane → `/pharmacies/{id}`, pazar → `/markets/...`) |

`MapItemDto`: `id, kind (POI|PHARMACY|MARKET), category, name, address, lat, lng, phone, openingHours (serbest metin), description, neighborhood {id,name}|null, sourceCheckedOn (YYYY-MM-DD|null)`.
`category`: `HOSPITAL, HEALTH_CENTER, SCHOOL, MOSQUE, PARK, PUBLIC_BUILDING, ASSEMBLY_AREA, LIBRARY, BUS_TERMINAL, OTHER` + katman olarak `PHARMACY`, `MARKET_PLACE`.

**Panel** (`/api/v1/admin/poi`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN, `no-store`): `GET ?q=&category=&active=&limit=&offset=` → `{ total, items }`,
`GET /{id}`, `POST` (zorunlu: `name, category, lat, lng, source, sourceCheckedOn`), `PATCH /{id}` (adres, koordinat, telefon ya da saat değişirse yeni
`sourceCheckedOn` zorunlu), `DELETE /{id}` (kalıcı; gizlemek için `active: false`). Yazmalar `audit_logs`'a aynı işlemde (`POI_CREATED/UPDATED/DELETED`).

### Uygulama içeriği (K-276)

| Yöntem | Yol | Not |
|---|---|---|
| GET | `/api/v1/app-content?section=ASK` | Herkese açık, `max-age=300`. `{ items: AppContentItemDto[] }`; bölüm verilmezse hepsi, yalnız görünür kayıtlar, bölüm ve sıra düzeninde |

**Panel** (`/api/v1/admin/app-content`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN, `no-store`): `GET ?section=&q=&active=&limit=&offset=` → `{ total, items, sections }`, `POST`, `PATCH /{id}`, `DELETE /{id}`. `links` alanı her satırda `Yazı | adres` taşır (`https://`, `tel:`, `w/…`, `pay`). Metin, telefon, düğme veya tarih değişince `sourceCheckedOn` da gönderilir.

## Çöp toplama ve temizlik günleri (Faz 4, §6.7, K-085)
Dal: `feat/faz4-waste-collection` (`feat/faz4-poi` üstüne).

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/waste-collection?neighborhoodId=&from=&to=` | Herkese açık, `max-age=300`. `neighborhoodId` zorunlu; `from` varsayılan bugün, `to` varsayılan `from`+6, en çok 31 gün. Yanıt `{ configured, neighborhood {id,name}, days: [{ date, items: [{ type, timeNote, note, status, reason, otherDate }] }] }` |

`type`: `HOUSEHOLD, RECYCLING, BULKY, GARDEN, STREET_CLEANING, OTHER`. `status`: `SCHEDULED`, `CANCELLED`, `MOVED_AWAY` (`otherDate` = yeni gün),
`MOVED_HERE` (`otherDate` = asıl gün). `timeNote` serbest metin (ör. "20:00'den sonra çıkarın"). `configured: false` = bu mahallenin takvimi girilmedi.

**Panel** (CONTENT_EDITOR / ADMIN / SUPER_ADMIN, `no-store`):

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/admin/waste-schedules?neighborhoodId=` | Haftalık kurallar |
| POST | `/api/v1/admin/waste-schedules` | Zorunlu: `neighborhoodId, type, weekday (0=Pzt…6=Paz), activeFrom, source, sourceCheckedOn`; isteğe bağlı `timeNote, note, activeTo` |
| PATCH | `/api/v1/admin/waste-schedules/{id}` | Gün, saat, tür, mahalle ya da geçerlilik değişirse yeni `sourceCheckedOn` zorunlu |
| DELETE | `/api/v1/admin/waste-schedules/{id}` | Yanlış girişler için; kuralı bitirmek için `activeTo` |
| GET | `/api/v1/admin/waste-exceptions?from=&to=` | Varsayılan bugün−7 … +90 |
| POST | `/api/v1/admin/waste-exceptions` | `{ neighborhoodId? (boş = ilçe), type? (boş = tümü), date, kind: CANCELLED\|MOVED, movedTo? (MOVED için, ±14 gün), reason }`. Aynı mahalle+tür+gün için ikinci kayıt 409 `WASTE_EXCEPTION_EXISTS` |
| PATCH | `/api/v1/admin/waste-exceptions/{id}` | K-116: yanlış girilen istisnayı düzelt (silip yeniden eklemek yerine). POST alanlarının herhangi biri; birleşen kayıt oluşturma kurallarına uymalı (400 `details.fields`), `CANCELLED` yapılırsa `movedTo` düşer, `MOVED` yalnız gerekçe değişince eski hedef günü korur; aynı mahalle+tür+günde başka istisna 409 `WASTE_EXCEPTION_EXISTS`. Denetim `WASTE_EXCEPTION_UPDATED` (yalnız değişen alanlar; değişiklik yoksa kayıt yok) |
| DELETE | `/api/v1/admin/waste-exceptions/{id}` | |

## Kesinti bildirimleri (Faz 4, §6.7, K-086)
Dal: `feat/faz4-outages` (`feat/faz4-waste-collection` üstüne).

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/outages?neighborhoodId=&utility=` | Herkese açık, `max-age=60`. Süren, 14 gün içinde başlayacak ve son 24 saatte biten kesintiler; süren önce. `neighborhoodId` verilirse ilçe geneli + o mahalle. Yanıt `{ at, items: OutageDto[] }` |
| GET | `/api/v1/outages/{id}` | |

`OutageDto`: `id, utility (WATER|ELECTRICITY|NATURAL_GAS|ROAD|OTHER), title, description, provider, providerPhone, neighborhoodIds, districtWide, affectedArea,
startsAt, endsAt|null (tahmini; boş = belli değil), resolvedAt, status (PLANNED|ACTIVE|ENDED|RESOLVED), urgent`. `ENDED` = tahmini bitiş geçti ama giderildiği teyit edilmedi.

**Panel** (`/api/v1/admin/outages`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN, `no-store`):

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/admin/outages?status=&limit=&offset=` | `{ total, items: AdminOutageDto[] }` (`OutageDto` + `source, pushRequestedAt, pushSentAt, pushRecipients, createdAt, updatedAt`) |
| GET | `/admin/outages/{id}` | |
| POST | `/admin/outages` | Zorunlu: `utility, title, description, provider, startsAt, source`. İsteğe bağlı: `providerPhone, neighborhoodIds (boş = ilçe), affectedArea, endsAt, urgent, requestPush` |
| PATCH | `/admin/outages/{id}` | Aynı alanlar (`requestPush` hariç); giderilmiş kesinti 409 `OUTAGE_RESOLVED` |
| POST | `/admin/outages/{id}/resolve` | Giderildi; gönderilmemiş bildirim isteği düşer |
| POST / DELETE | `/admin/outages/{id}/push` | Bildirim iste / gönderilmemiş isteği geri çek. Gönderilmişse 409 `OUTAGE_PUSH_SENT` |
| DELETE | `/admin/outages/{id}` | Yumuşak silme (yanlış giriş) |

Bildirim, dakikada bir çalışan iş tarafından **tek seferlik** gönderilir: etkilenen mahallelerde oturan ve "Kesintiler" bildirimini açmış vatandaşlara.

## Anketler (Faz 4, §6.7, K-087)
Dal: `feat/faz4-surveys` (`feat/faz4-outages` üstüne). Gizli oy: "oy verdi" kaydı ile seçimler ayrı tablolarda, birbirine bağlanmaz.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/surveys?neighborhoodId=` | Herkese açık, `max-age=60`. Açık anketler (bitişe göre) + son 30 günde kapananlar. `SurveySummaryDto[]`: `id, title, description, neighborhoodIds, opensAt, closesAt, status (OPEN\|CLOSED), resultsAvailable` |
| GET | `/api/v1/surveys/{id}` | + `questions: [{ id, text, kind (SINGLE\|MULTI), maxChoices, required, options: [{id, text}] }]` |
| GET | `/api/v1/surveys/{id}/results` | Yalnızca kapandıktan sonra ve `resultsAvailable` ise (yoksa 403). `{ surveyId, ballots, questions: [{ id, text, kind, options: [{ id, text, count, percent }] }] }` |
| POST | `/api/v1/surveys/{id}/votes` | `CitizenAuth`. `{ answers: [{ questionId, optionIds: [] }] }` → 201 `{ surveyId, votedAt }`. Hesap başına bir oy: 409 `SURVEY_ALREADY_VOTED`; kapalı: 409 `SURVEY_CLOSED`; hedef mahallede değil ya da mahalle seçilmemiş: 403 `SURVEY_NOT_ELIGIBLE`; geçersiz cevap: 400 `details.questionIds` |
| GET | `/api/v1/me/survey-votes` | `CitizenAuth`. `[{ surveyId, votedAt }]` (seçimler dönmez) |

**Panel** (`/api/v1/admin/surveys`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN): `GET` (liste, `ballots` sayısıyla), `GET /{id}`, `GET /{id}/results`
(her zaman; ayrıca `byNeighborhood` katılımı, 10'dan az oylu mahalleler `neighborhoodId: null` "Diğer"de), `POST` (`title, description, neighborhoodIds?, opensAt,
closesAt, resultsPublic?, questions: [{ text, kind, maxChoices?, required?, options: string[2..10] }] [1..20]`), `PATCH /{id}` (yayından sonra yalnızca
`title, description, closesAt, resultsPublic`; diğerleri 409 `SURVEY_PUBLISHED`), `POST /{id}/publish`, `POST /{id}/close`, `DELETE /{id}` (taslak ya da kapanmış).

## Kayıp / bulunan ilanları (Faz 4, §6.7, K-088)
Dal: `feat/faz4-lost-found` (`integration/2026-12` üstüne). Fotoğraf hattı şikayetlerle aynı (EXIF/GPS silinir, ClamAV, küçük resim).

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/lost-found?kind=&category=&neighborhoodId=&page=&limit=` | Herkese açık, `max-age=60`. Yayındaki ilanlar, yeniden eskiye. `{ items: [{ id, kind (LOST\|FOUND), category, title, placeText, neighborhoodId, neighborhoodName, eventDate, publishedAt, hasContact, cover }], total, page, limit }`. **Telefon yoktur.** |
| GET | `/api/v1/lost-found/{id}` | Yayındaki ya da `RESOLVED` kapanmış ilan; değilse 404. + `description, status, closeReason, photos: [{ id, mime, width, height, url, thumbUrl }]` (bağlantılar kısa ömürlü) |
| GET | `/api/v1/lost-found/{id}/contact` | `CitizenAuth`. `{ phone }` (E.164); ilan yayında değilse ya da numara paylaşılmamışsa 404 |
| POST | `/api/v1/lost-found` | `CitizenAuth`, **`Idempotency-Key` zorunlu** (yoksa 400 `IDEMPOTENCY_KEY_REQUIRED`). JSON ya da çok parçalı (en çok 3 `photos`, 8 MB). `{ kind, category, title, description, eventDate (YYYY-MM-DD), neighborhoodId?, placeText?, contactPhone? }` → 201 `MyLostFoundDto` (tekrar: 200, aynı ilan). `status=PUBLISHED`, ya da kırıcı ifade / kişisel bilgi varsa `PENDING_REVIEW` + `moderationReasons`. 400 `LOST_FOUND_DATE_INVALID`, `VALIDATION_FAILED` (`contactPhone`); 409 `LOST_FOUND_LIMIT` (5 açık ilan); 415 `MEDIA_TYPE_UNSUPPORTED` |
| GET | `/api/v1/me/lost-found` | `CitizenAuth`. Kendi ilanlarım (+ `contactPhone`, `moderationReasons`, `rejectionReason`, `expiresAt`) |
| POST | `/api/v1/lost-found/{id}/close` | `CitizenAuth`. `{ reason: RESOLVED\|WITHDRAWN }` → 200. Başkasının ilanı: 404. Zaten kapalı: 409 `LOST_FOUND_CLOSED`. Fotoğraflar ve telefon silinir |

**Panel** (`/api/v1/admin/lost-found`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN): `GET ?status=&kind=&category=&neighborhoodId=&page=&limit=` (`neighborhoodId` süzgeci K-118'e kadar kabul edilip yok sayılıyordu; `status=PENDING_REVIEW` moderasyon kuyruğu, eskiden yeniye; `AdminLostFoundDto`: + `userId`), `GET /{id}`, `POST /{id}/approve`, `POST /{id}/reject` `{ reason }` (3–300; ilan sahibine görünür), `POST /{id}/remove` `{ note? }` (yayındaki/bekleyen ilanı kaldırır; fotoğraf ve telefon silinir). Bekleyen olmayana approve/reject: 409 `LOST_FOUND_NOT_PENDING`. Denetim: `LOST_FOUND_APPROVED|REJECTED|REMOVED`.

`GET /me/export` yanıtına `lostFoundPosts` eklendi (K-088).

**Bildir (K-126, dal `feat/api-faz4-lost-found-report`):**
- `POST /api/v1/lost-found/{id}/report` — `CitizenAuth`. `{ reason: SPAM|SCAM|OFFENSIVE|PERSONAL_DATA|OTHER, note? (≤300, yalnız moderatör görür) }` → 200 `{ received: true }`. Kişi başına ilan başına bir bildirim; tekrar aynı yanıtı verir, iki kez sayılmaz. Kendi ilanı 409 `LOST_FOUND_OWN_POST`; kapalı/olmayan ilan 404; 24 saatte 10'dan fazla 429 `LOST_FOUND_REPORT_LIMIT`. **3 farklı bildirim** yayındaki ilanı `PENDING_REVIEW` yapar ve `moderationReasons`'a `REPORTED` ekler (herkese açık listeden düşer). Bildiren, sonucu ya da başka bildirimleri göremez.
- Panel: `GET /api/v1/admin/lost-found?reported=true` — bakılmamış bildirimi olan ilanlar, en çok bildirilen önce. `AdminLostFoundDto` + `openReportCount`, `reports: [{ reason, note, createdAt, reviewedAt }]` (bildiren kişi **yok**). `POST /{id}/approve`, `/reject`, `/remove` açık bildirimleri kapatır ve sayacı sıfırlar. `POST /{id}/dismiss-reports` — yayındaki ilan uygun: bildirimler kapanır, sayaç sıfırlanır (yayında değilse 409 `LOST_FOUND_NOT_PUBLISHED`); denetim `LOST_FOUND_REPORTS_DISMISSED`.
- `GET /me/export` → `lostFoundReports: [{ postId, reason, note, createdAt }]`. Hesap anonimleşince bildirim sayılmaya devam eder, bildiren ve not silinir.

## Fotoğraf yarışması "Hemşehri Objektifi" (Faz 4, §7, K-089)
Dal: `feat/faz4-photo-contest` (`feat/faz4-lost-found` üstüne; fotoğraf tablosu oradan). `phase`: `DRAFT, UPCOMING, SUBMISSIONS, JUDGING, VOTING, COUNTING, RESULTS`.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/photo-contests` | Herkese açık, `max-age=60`. Yayındaki yarışmalar (bitişi 1 yıldan yeni). `ContestDto[]`: `id, title, description, phase, submissionsOpenAt, submissionsCloseAt, votingOpensAt, votingClosesAt, maxEntriesPerUser` |
| GET | `/api/v1/photo-contests/{id}` | Taslak: 404 |
| GET | `/api/v1/photo-contests/{id}/entries?page=&limit=` | Onaylı fotoğraflar; yalnızca `VOTING/COUNTING/RESULTS` (yoksa 409 `CONTEST_PHASE`). Yarışmaya özgü sabit sıra, oy sayısı yok. `{ items: [{ id, title, caption, locationName, photographerName, photo }], total, page, limit }` |
| GET | `/api/v1/photo-contests/{id}/results` | Yalnızca `RESULTS` (yoksa 409 `CONTEST_RESULTS_NOT_READY`). `{ contestId, totalVotes, ranking: [{ …entry, rank, votes }] }`; eşit oy aynı sıra |
| POST | `/api/v1/photo-contests/{id}/entries` | `CitizenAuth`, çok parçalı, **`Idempotency-Key` zorunlu**. Alanlar: `photo` (tek dosya, JPEG/PNG/WebP ≤ 8 MB), `title` (3–80), `photographerName` (2–60), `rightsConsent=true`, `caption?`, `locationName?` → 201 `MyEntryDto` (`status=PENDING_REVIEW`; tekrar: 200). 400 (`rightsConsent`/`photo`), 409 `CONTEST_PHASE` (gönderim dönemi değil), 409 `CONTEST_ENTRY_LIMIT`, 415 |
| POST | `/api/v1/photo-contests/{id}/vote` | `CitizenAuth`. `{ entryId }` → 201 `{ contestId, entryId, votedAt }`. 409 `CONTEST_PHASE` (oylama değil), 409 `CONTEST_ALREADY_VOTED`, 403 `CONTEST_OWN_ENTRY`, 404 (onaysız/başka yarışmanın gönderisi) |
| POST | `/api/v1/photo-contest-entries/{id}/withdraw` | `CitizenAuth`. Oylama başlayana kadar; fotoğraf silinir. Başkasının gönderisi 404 |
| GET | `/api/v1/me/photo-contest-entries` | `CitizenAuth`. Kendi gönderilerim (+ `status`, `rejectionReason`) |
| GET | `/api/v1/me/photo-contest-votes` | `CitizenAuth`. `[{ contestId, entryId, votedAt }]` |

**Panel** (`/api/v1/admin/photo-contests`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN): `GET` (liste; `entryCounts`, `votes`), `GET /{id}`, `POST` `{ title, description, submissionsOpenAt, submissionsCloseAt, votingOpensAt, votingClosesAt, maxEntriesPerUser? }` (sıra bozuksa 400 `DATE_RANGE_INVALID`), `PATCH /{id}` (yayından sonra yalnızca başlık/açıklama; 409 `CONTEST_PUBLISHED`), `POST /{id}/publish`, `DELETE /{id}` (taslak), `GET /{id}/entries?status=&page=&limit=` (`AdminEntryDto`: + `userId`, `votes`; `PENDING_REVIEW` kuyruk), `POST /entries/{entryId}/approve`, `POST /entries/{entryId}/reject` `{ reason }` (bekleyeni reddeder, onaylıyı geri çeker + oylarını siler; oylama bittiyse 409 `CONTEST_PHASE`; bekleyen olmayana 409 `CONTEST_ENTRY_NOT_PENDING`), `GET /{id}/results` (anlık sayılar), `POST /{id}/publish-results` (yalnızca `COUNTING`). Denetim: `PHOTO_CONTEST_*`.

`GET /me/export` yanıtına `photoContestEntries` ve `photoContestVotes` eklendi (K-089).

**Galeriye alma (K-127, dal `feat/api-faz5-contest-gallery`):** gönderimde isteğe bağlı ayrı izin `galleryConsent=true` (çok parçalı alan; varsayılan false). `MyEntryDto`'ya `galleryConsent`, `AdminEntryDto`'ya `galleryPhotoId` eklendi. `POST /api/v1/admin/photo-contests/entries/{entryId}/promote-to-gallery` `{ title?, locationName?, sortOrder?, active? (varsayılan true), lat?+lng? }` → 201 `{ galleryPhotoId, entryId, contestId, rank, votes, title, photographer, license: "CONTEST_CONSENT", licenseNote, active }`. Koşullar: yarışma `RESULTS` (yoksa 409 `CONTEST_PHASE`), gönderi onaylı ve sahibi hesabını silmemiş (409 `CONTEST_ENTRY_NOT_APPROVED`), galeri izni var (409 `CONTEST_GALLERY_CONSENT_MISSING`), daha önce alınmamış (409 `CONTEST_ALREADY_IN_GALLERY`), fotoğraf taraması bitmiş (409 `MEDIA_SCAN_PENDING`) ve virüslü/başarısız değil (409 `MEDIA_REJECTED`); tek koordinat 400. Fotoğraf `gallery/` altına kopyalanır, `/gallery` ve `/home` önbelleği geçersiz kılınır. Denetim: `PHOTO_CONTEST_ENTRY_TO_GALLERY`. `GET /me/export` → `photoContestEntries[].galleryConsentAt`.

## Esnaf rehberi (Faz 4, §6.7, K-120)
Dal: `feat/faz4-business-directory` (`feat/faz4-photo-contest` üstüne). Kayıtları yalnızca belediye girer; her kayıtta kaynak notu ve kontrol tarihi vardır.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/directory/categories` | Herkese açık, `max-age=300`. `[{ id, name, icon, businessCount }]` (aktif kategoriler, sıraya göre) |
| GET | `/api/v1/directory/businesses?categoryId=&neighborhoodId=&q=&page=&limit=` | Herkese açık. Ada göre sıralı; `q` ad içinde arar (≥ 2 harf). `{ items: [{ id, categoryId, categoryName, name, description, address, neighborhoodId, neighborhoodName, lat, lng, phone, website, hoursText, checkedOn }], total, page, limit }` — `sourceNote` yoktur |
| GET | `/api/v1/directory/businesses/{id}` | Pasif/silinmiş/pasif kategorideki işletme: 404 |

**Panel** (`/api/v1/admin/directory`, CONTENT_EDITOR / ADMIN / SUPER_ADMIN): `GET /categories`, `POST /categories` `{ name, icon?, sortOrder?, active? }` (aynı ad 409 `DIRECTORY_CATEGORY_EXISTS`), `PATCH /categories/{id}`, `DELETE /categories/{id}` (içinde işletme varsa 409 `DIRECTORY_CATEGORY_NOT_EMPTY`); `GET /businesses?…&inactiveOnly=` (+ `sourceNote`, `active`, `updatedAt`), `GET /businesses/{id}`, `POST /businesses` `{ categoryId, name, address, sourceNote, sourceCheckedOn (YYYY-MM-DD), description?, neighborhoodId?, lat?+lng?, phone?, website?, hoursText?, active? }` (400 `details.fields`: `name, address, phone, website, lat, lng, sourceNote, sourceCheckedOn, categoryId`; 400 `NEIGHBORHOOD_NOT_FOUND`), `PATCH /businesses/{id}` (ad/adres/telefon/saat/web değişirse yeni, eskisinden geri olmayan `sourceCheckedOn` zorunlu → 400 `sourceCheckedOn`), `DELETE /businesses/{id}` (yumuşak silme). Denetim: `DIRECTORY_CATEGORY_*`, `BUSINESS_*`.

## Vefat ilanları (Faz 4, §6.7, K-121) — varsayılan KAPALI
Dal: `feat/faz4-obituaries` (`feat/faz4-business-directory` üstüne). Belediyenin yazılı onayı olmadan açılmaz; yalnızca personel girer, hazırlayan yayınlayamaz.

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/api/v1/obituaries` | Herkese açık, `max-age=30`. `{ enabled, items: [{ id, deceasedName, birthYear, neighborhoodId, neighborhoodName, message, funeralAt, funeralPlace, burialPlace, condolencePlace, publishedAt }] }`; özellik kapalıysa `{ enabled: false, items: [] }`. Süresi dolan listelenmez |
| GET | `/api/v1/obituaries/{id}` | Yayında ve süresi dolmamışsa; özellik kapalıysa/geri çekilmişse/süresi dolmuşsa 404 |

**Panel** (`/api/v1/admin/obituaries`): `GET /feature` (CONTENT_EDITOR+) → `{ enabled, approvalNote, changedAt }`; `PUT /feature` `{ enabled, approvalNote? }` (**yalnızca ADMIN/SUPER_ADMIN**; açarken `approvalNote` zorunlu → 400); `GET ?status=` ve `GET /{id}` (CONTENT_EDITOR, ADMIN, SUPER_ADMIN; + `status, familyConsentNote, familyConsentOn, expiresAt, createdById, publishedById, withdrawnAt, withdrawReason`); `POST` `{ deceasedName, familyConsentNote, familyConsentOn, birthYear?, neighborhoodId?, message?, funeralAt?, funeralPlace?, burialPlace?, condolencePlace? }` → 201 taslak (400 `details.fields`: kişisel veri/hakaret içeren serbest metin alanları, `deceasedName, birthYear, familyConsentNote, familyConsentOn`); `PATCH /{id}` (yalnızca taslak, 409 `OBITUARY_NOT_DRAFT`); `POST /{id}/publish` (**ADMIN/SUPER_ADMIN**; hazırlayan olamaz → 403 `OBITUARY_SELF_PUBLISH`; özellik kapalı → 409 `OBITUARY_DISABLED`); `POST /{id}/withdraw` `{ reason }` (yayındaki; değilse 409 `OBITUARY_NOT_PUBLISHED`); `DELETE /{id}` (taslak). Denetim: `OBITUARIES_ENABLED|DISABLED`, `OBITUARY_*`.

## Panel boşlukları ve uygulama bütünlük jetonu (K-122)
Dal: `feat/api-panel-gaps` (`feat/faz4-obituaries` üstüne).

- `GET /api/v1/admin/staff?unitId=` — `UNIT_MANAGER`: `unitId` zorunlu (400), yalnızca kendi birimi (başka birim 404); `[{ id, fullName, role (STAFF|UNIT_MANAGER|LIBRARY_STAFF), status (ACTIVE|SUSPENDED) }]`. `ADMIN`/`SUPER_ADMIN`: `StaffAccountDto[]`, `unitId` süzgeç. Diğer roller 403.
- `GET /api/v1/admin/complaints/{id}` — `timeline[]` olaylarına `actorKind` (`STAFF|CITIZEN|SYSTEM`) ve `actorName` (personel adı; diğerlerinde null) eklendi.
- `POST /api/v1/auth/otp/request` — isteğe bağlı `integrityToken`, `integrityPlatform` (`ANDROID|IOS`); nonce = SHA-256(hex) of E.164 telefon. `APP_INTEGRITY_MODE=off|monitor|enforce`; `enforce` iken geçersiz/eksik/doğrulanamayan 403 `APP_INTEGRITY_FAILED`. Doğrulayıcı adaptörü yokken `enforce` ile başlatma reddedilir.

## Hız sınırları, sözleşme ve güvenlik taraması (Faz 5, K-123…K-125)
Dallar: `feat/api-faz5-zap-scan` (K-123), `feat/api-faz5-load-target` (K-124), `feat/api-faz5-redis-rate-limit` (K-125),
hepsi `feat/api-panel-gaps` üstünde; `feat/api-faz5-openapi-docs` üçünü birleştirir.

**Hız sınırları** (istemci açısından yanıtlar değişmedi):

| Kapsam | Sınır | Yanıt | Sayaç |
|---|---|---|---|
| OTP isteği, numara başına | `OTP_MAX_PER_PHONE_PER_HOUR` (5) / saat | 429 `OTP_RATE_LIMITED` | Redis (tüm kopyalar ortak, atomik); Redis yoksa DB sayımı |
| OTP isteği, IP başına | `OTP_MAX_PER_IP_PER_HOUR` (20) / saat | 429 `OTP_RATE_LIMITED` | aynı |
| OTP doğrulama | kod başına `OTP_MAX_ATTEMPTS` (5) | 429 `OTP_TOO_MANY_ATTEMPTS` | DB (atomik, değişmedi) |
| Panel girişi, IP başına | 30 / 15 dk | 429 `RATE_LIMITED` | Redis; Redis yoksa süreç içi |
| Panel hesabı | 5 hatalı deneme → 15 dk kilit | 423 `STAFF_ACCOUNT_LOCKED` | DB (değişmedi) |
| Şikayet | 24 saatte 10 | 429 `COMPLAINT_RATE_LIMITED` | DB (değişmedi) |
| Şikayete "ek bilgi" (`POST /complaints/:id/comments`), hesap başına | 20 / saat | 429 `RATE_LIMITED` + `Retry-After` (K-171) | Redis; Redis yoksa süreç içi |
| Cihaz kaydı (`POST /devices`), hesap başına | 30 / saat | aynı | aynı |
| "Verilerimi indir" (`GET /me/export`), hesap başına | 5 / saat | aynı | aynı |

Hesap başına sınırlar IP'ye değil kullanıcı kimliğine bağlıdır (CGNAT arkasındaki vatandaşlar birbirini kesmez). 429 gövdesinde
`details.retryAfterSeconds`, başlıkta `Retry-After` (saniye) bulunur; istemci bu süre dolmadan yeniden denememelidir. Hangi yazma ucunun
hangi frenle korunduğu `src/common/http-policy.spec.ts` içindeki listede; yeni bir vatandaş yazma ucu bu listeye girmeden test geçmez.
Herkese açık önbellek (`public, max-age`) yalnızca girişsiz `GET` uçlarında olabilir; girişli yanıtlar `no-store`/`private` kalır.

Sınır pencereleri sabittir ve ilk istekle başlar; reddedilen istekler de sayılır. Redis kesintisinde istek beklemez (250 ms zaman
aşımı, ardından geri dönüş). IP, `TRUST_PROXY` ayarıyla doğru okunmalıdır (K-103).

**Sözleşme düzeltmesi:** aynı adlı iki DTO, şemalardan birinin diğerini sessizce ezmesine yol açıyordu. Yeniden adlandırıldı:
esnaf rehberi kategorisi `CategoryDto` → `DirectoryCategoryDto`; fotoğraf yarışması oyu `VoteDto` → `ContestVoteDto`,
`MyVoteDto` → `MyContestVoteDto`. Şikayet `CategoryDto` ve anket `VoteDto`/`MyVoteDto` adları korunur; artık doğru şemayı gösterirler.
Yol ve gövde alanları değişmedi. Test: `openapi-contract.int.spec.ts` yinelenen DTO adı uyarısında kırmızı olur.

**Ortam değişkenleri:** `DATABASE_POOL_MAX` (kopya başına DB havuzu, varsayılan 10; K-124). `REDIS_URL` artık hız sınırı için de
kullanılır (K-125).

**Güvenlik taraması:** OWASP ZAP otomasyon planı `infra/zap/` (misafir, vatandaş, yönetici kimliğiyle); sonuçlar
`docs/GUVENLIK-TARAMASI.md` (K-123). **Yük testi:** hedef ölçek betikleri `infra/k6/`, plan `docs/YUK-TESTI.md` §5 (K-124).

## Sözleşme testleri (Faz 5, K-173)
`src/contract.int.spec.ts` gerçek yanıtları `openapi.json` şemasıyla karşılaştırır (eksik/yanlış türde/şemada olmayan alan = kırmızı).
Bu turda belgeye eklenen, zaten gönderilen alanlar (istemciler için **yeni değil**, yalnızca artık tipli):

| Uç | Eklenen şema |
|---|---|
| `GET /services/{id}` | `unit: { id, name, address?, phone?, lat?, lng? }` (`PublicServiceDetailDto`) |
| Vatandaş şikayet ayrıntısı (`GET /complaints/{trackingNo}` ve aynı gövdeyi dönen yazma uçları) | `photos: ComplaintPhotoDto[]` (`id, kind, mime, width?, height?, url?, thumbUrl?, scanStatus, createdAt`; `url` 10 dk geçerli) |
| `POST /complaints` | + `photoUploadFailed: boolean` (`CreatedComplaintDto`): `true` ise şikayet kayıtlı, fotoğrafları `POST /complaints/{id}/photos` ile yeniden gönderin |

Yanıt şeması henüz olmayan JSON uçlarının listesi testte (`UNDOCUMENTED_RESPONSES`); liste yalnızca küçülebilir.
