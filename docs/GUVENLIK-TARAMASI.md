# Güvenlik Taraması (OWASP ZAP) — KESTELİM API

> CLAUDE.md §10.2 ("belediyeye sunmadan önce en az bir otomatik güvenlik taraması"), §13 Faz 5 ("kritik/yüksek bulgu 0").
> Betikler: `infra/zap/`. Karar: K-123. **Bu sayfadaki her sayı ölçülmüştür**; ölçülmeyen "ölçülmedi" diye yazılır.

## 1. Kapsam ve ortam

| | Bu tarama |
|---|---|
| Araç | OWASP ZAP 2.16.1 (Automation Framework, `infra/zap/plan.yaml`), Java 21, başsız |
| Hedef | Yerel API (`node dist/main.js`, `NODE_ENV=staging`), atılabilir PostgreSQL 16 (`kestelim_zaptest`) |
| Kod | `feat/api-faz5-zap-scan` (taban `feat/api-panel-gaps` @ e9900dc) + NUL bayt düzeltmesi (§3.1) |
| Yüzey | `packages/api-contract/openapi.json`: 210 yol, **270 işlem** + `/health`, `/health/ready`, `/metrics`, bilinmeyen yol |
| Kimlikler | **misafir** (jetonsuz), **vatandaş** (`[ZAP] Vatandaş`), **yönetici** (`[ZAP] Yönetici`, ADMIN). Kimlikli koşumlarda kimliği bitiren 4 uç çıkarıldı (`DELETE /me`, çıkış uçları; `filter-openapi.mjs`) |
| Tarama | Pasif + aktif, varsayılan politika, güç/eşik **orta**, rol başına üst sınır 25 dk (her biri ~6 dk'da bitti) |
| Tarih | 2026-12-17 |
| Kapsam dışı | Yönetim paneli (Next.js) ve mobil uygulama (MobSF ayrı iş), TLS/barındırma (üretim ortamı yok), kimlik doğrulama akışının kendisi (OTP → jeton; ZAP jetonu hazır alır), iş mantığı yetki hataları (IDOR taraması K-100 ayrı yapıldı) |

## 2. Sonuç (düzeltmeden sonraki son koşum)

| Rol | Yüksek | Orta | Düşük | Bilgi | API'de 5xx |
|---|---|---|---|---|---|
| misafir | 0 | 0 | 2 | 2 | 0 |
| vatandaş | 1* | 0 | 2 | 2 | 0 |
| yönetici | 1* | 0 | 2 | 2 | 0 |

\* İkisi de incelendi ve **yanlış pozitif** olarak sınıflandı (§3.2, §3.3). **Doğrulanmış yüksek/kritik bulgu: 0.**
"API'de 5xx" = tarama süresince API logundaki `"level":"error"` satırı (ZAP 500'leri her zaman uyarıya çevirmez).

## 3. Bulgular

### 3.1 DÜZELTİLDİ — NUL bayt 500 hatası veriyordu (gerçek bulgu)
İlk koşumda API logunda **13 sunucu hatası**: gövde ya da sorguda `\u0000` olan istekler PostgreSQL'de
`22021 invalid byte sequence for encoding "UTF8": 0x00` ile 500 döndü (`POST /devices`; panelde `GET /admin/events`,
`/admin/pharmacies`, `/admin/poi` arama süzgeçleri). Güvenlik açığı değil (veri yazılmadı, iç ayrıntı istemciye gitmedi: yanıt
standart `INTERNAL_ERROR`), ama girdi hatası 400 olmalı ve hata günlüğünü/alarmı kirletmemeli.
**Düzeltme:** genel `RejectNulBytePipe` (gövde, sorgu, yol parametreleri; iç içe nesne ve anahtarlar dahil) → 400
`VALIDATION_FAILED`, doğrulamadan ve veritabanından önce (`apps/api/src/common/nul-byte.pipe.ts`). Dosya baytları (Buffer) muaf.
Testli; gerçek API'de dört istek 500 → 400 doğrulandı; son koşumda 5xx **0**.

### 3.2 Yanlış pozitif — "Path Traversal" (Yüksek, güven Düşük), `POST /devices` `appVersion`
ZAP, yol son parçasını (`devices`) parametreye koyup yanıt aynı kalınca işaretler. `appVersion` yalnızca `devices.app_version`
sütununa metin olarak yazılır, hiçbir dosya yolunda kullanılmaz (kod araması); `../../../../etc/passwd` değeri gönderilerek elle
denendi: 200 ve değer aynen metin olarak saklandı. Dosya sistemi erişimi yok.

### 3.3 Yanlış pozitif — "Cross Site Scripting (Persistent)" (Yüksek, güven Orta), acil numaralar
Önceki yönetici taraması panel ucundan acil numara kaydına `--><script>…` yazdı; ZAP aynı metni herkese açık
`GET /emergency-contacts` yanıtında görünce işaretledi. API yalnızca JSON döner: `Content-Type: application/json`,
`X-Content-Type-Options: nosniff`, CSP `default-src 'none'` (üretim). Tarayıcı bunu sayfa olarak çalıştırmaz. Kodlama
gösterim katmanında yapılır (§10.2 "çıktı kodlama"): panel React ile otomatik kaçışlar (tek `dangerouslySetInnerHTML`
giriş ekranında yerel üretilen TOTP karekodu SVG'si, sunucu verisi değil); mobil Compose `Text` HTML işlemez.
Acil numara, duyuru vb. içerik yalnızca yetkili personelce girilir ve denetim kaydına düşer.
Aynı kökten gelen **Düşük** uyarılar: "XSS Weakness (Persistent in JSON Response)" (ZAP'ın kendisi güveni Düşük verir) ve
"Private IP Disclosure" (taramanın kendi yazdığı `10.0.0.x` metni).

### 3.4 Not — staging'de API CSP'si gevşek
`NODE_ENV` production değilse Swagger UI açılır ve tüm API yanıtlarında helmet'in varsayılan CSP'si kullanılır (üretimde
`default-src 'none'`). JSON API için etkisi yok; staging'in herkese açık olacağı durumda `/api/docs`'u kapatmak ayrı küçük iş
(kullanıcı/belediye kararı: hazırlık ortamı kime açık).

### 3.5 Bilgi
"Authentication Request Identified" (panel giriş ucu tanındı), "User Agent Fuzzer" (farklı User-Agent'larla aynı yanıt —
beklenen). Eylem gerekmez.

## 4. Ölçülmeyenler / kalanlar
- **Üretime eş ortamda** tarama (TLS, ters vekil, gerçek başlıklar): barındırma seçilince.
- **MobSF** (mobil statik/dinamik analiz) ve panelin (Next.js) taranması: ayrı işler.
- Kimlik akışının ZAP ile uçtan uca taranması (OTP → jeton → yenileme): ZAP betikli kimlik doğrulama gerektirir; OTP/oturum
  güvenliği birim + entegrasyon testleriyle kapsanıyor (K-005, K-030, K-125).
- Yüksek güç/düşük eşik ("insane") koşum: orta ayarla yapıldı; satış öncesi raporda bir kez daha uzun koşum önerilir.

## 5. Nasıl tekrarlanır
`infra/zap/README.md`. Ham raporlar (`zap-<rol>.html/json`) depoya eklenmez (`infra/zap/reports/` yok sayılır); satış paketi
için son koşumun HTML raporları ayrıca saklanmalıdır.
