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
| `REFRESH_INVALID` | 401 | Yenileme jetonu geçersiz/süresi dolmuş |
| `REFRESH_REUSED` | 401 | Döndürülmüş jeton tekrar kullanıldı → tüm oturum ailesi iptal |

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
