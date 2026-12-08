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
