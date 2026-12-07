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

