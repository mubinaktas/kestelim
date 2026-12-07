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
