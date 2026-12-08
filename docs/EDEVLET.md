# e-Devlet ile Giriş — Hazırlık Notu (CLAUDE.md §5.2, K-039)

> **Durum:** Uygulanmadı. Yalnızca kodda takılma noktası (`AuthProvider`) ve bu plan var.
> e-Devlet Kapısı kimlik doğrulaması bir **kurum başvurusu ve protokolü** gerektirir; başvuruyu
> belediye yapar. Teknik ayrıntılar (uç adresleri, dönen alanlar, test ortamı) protokolden sonra
> kuruma verilir; aşağıdaki akış genel OAuth 2.0 / OpenID Connect varsayımıdır.
> `TODO(VERİ)`: belediye başvurusu ve resmî entegrasyon dokümanı gelince bu dosya güncellenir.

## 1. Neden ve ne zaman

- SMS OTP telefon numarasını kanıtlar, **kişiyi** kanıtlamaz. Bazı belediye işlemleri (ör. kimliğe
  bağlı başvurular, sosyal yardım randevusu ön kontrolü) ileride daha güçlü kimlik isteyebilir.
- Faz 5'te, belediye ile anlaşma ve başvuru sonrası. O zamana kadar giriş yalnız SMS OTP'dir.

## 2. Koddaki takılma noktası

`apps/api/src/auth/auth-provider.ts`:

| Tip | Görevi |
|---|---|
| `AuthProvider` | Bir giriş yöntemi: `start()` → istemcinin ne yapacağı (`CODE_SENT` ya da `REDIRECT`), `complete()` → `VerifiedIdentity` |
| `VerifiedIdentity` | Yalnızca "kim olduğu kanıtlanan kişi": yöntem, güvence düzeyi (`LOW` / `SUBSTANTIAL` / `HIGH`), doğrulanmış telefon **ya da** anahtarlı kimlik özeti (`subjectHash`), kişinin paylaşmayı kabul ettiği ad |
| `SmsOtpAuthProvider` | Bugünkü tek uygulama; `AuthService` girişini bu arayüzden yapar |

Oturum, jeton, cihaz, KVKK onayı ve hesap silme **yönteme bağlı değildir**: e-Devlet eklenince
yalnızca yeni bir `AuthProvider` ve hesap eşleme tablosu gelir.

## 3. Planlanan akış (varsayım)

1. Uygulama `POST /api/v1/auth/edevlet/start` çağırır (PKCE `code_challenge` S256 ile); sunucu
   `state` üretir (5 dk, tek kullanımlık) ve e-Devlet yetkilendirme adresini döner.
2. Uygulama adresi **sistem tarayıcısında** açar (Android Custom Tabs, iOS
   `ASWebAuthenticationSession`). Gömülü WebView **kullanılmaz** — kullanıcının e-Devlet şifresi
   uygulamanın görebileceği bir yere yazılmamalı.
3. e-Devlet, uygulamanın kayıtlı yönlendirme adresine (App Link / Universal Link) `code` + `state`
   ile döner; uygulama bunları `code_verifier` ile `POST /api/v1/auth/edevlet/complete`'e iletir.
4. Sunucu kodu e-Devlet'le değiştirir, kimliği doğrular, **TC kimlik numarasını yalnızca bellekte**
   tutup `subjectHash = HMAC-SHA256(EDEVLET_SUBJECT_PEPPER, tckn)` hesaplar ve numarayı atar.
5. `subjectHash` ile eşlenen hesap varsa oturum açılır; yoksa §4'e göre eşleme yapılır.

## 4. Hesap eşleme

- Yeni tablo (şimdi **oluşturulmadı**): `user_identities (user_id, provider, subject_hash UNIQUE,
  assurance, linked_at)`.
- Mevcut SMS hesabı olan kişi önce SMS ile girer, sonra profilden "e-Devlet ile doğrula" der →
  kimlik o hesaba bağlanır. Böylece iki ayrı hesap oluşmaz ve telefon numarası yine bildirim/OTP
  için kalır.
- Yalnızca e-Devlet ile ilk kez gelen kişiye telefon numarası sorulur (bildirim ve SMS yedeği için)
  ve SMS ile doğrulanır.
- Hesap silmede `user_identities` satırı silinir (özet bile kalmaz); 30 günlük bekleme K-028 ile aynı.

## 5. KVKK

- **TC kimlik no saklanmaz**, loglanmaz, istemciye dönmez. Saklanan tek şey anahtarlı özettir;
  anahtar (`EDEVLET_SUBJECT_PEPPER`) secret manager'dadır ve veritabanı sızıntısında özetten numara
  çıkarılamaz (11 haneli uzay kaba kuvvete açık olduğu için düz SHA-256 **kullanılmaz**).
- e-Devlet'ten yalnızca gereken nitelikler istenir (ad-soyad; doğum tarihi, adres vb. istenmez).
- Aydınlatma metnine yeni işleme amacı eklenir; e-Devlet ile giriş **isteğe bağlı** kalır —
  uygulamayı e-Devlet şifresi olmadan kullanmak her zaman mümkün olmalı (§9 "mağdur olmasın").

## 6. Güvenlik

- PKCE (S256) + `state` (tek kullanımlık, 5 dk) + `nonce` (OIDC ise); yönlendirme adresi tam eşleşme.
- İstemci sırrı yalnız sunucuda; mobil uygulamada sır yok.
- Güvence düzeyi oturuma yazılır; ileride hassas işlemler `assurance >= SUBSTANTIAL` isteyebilir.
- Rate-limit: `start` IP başına (OTP ile aynı sınırlayıcı).

## 7. Açık sorular (`TODO(VERİ)`)

- Belediyenin e-Devlet Kapısı kimlik doğrulama başvurusu: kim yapar, süresi, protokol koşulları.
- Resmî entegrasyon belgesi: protokol (OAuth 2.0 / OIDC / başka), dönen alanlar, test ortamı.
- Uygulamanın (bağımsız geliştirici ürünü) bu hizmeti belediye adına kullanmasının koşulları (§12).
