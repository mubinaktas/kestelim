# Yük Testi (k6) — KESTELİM API

> CLAUDE.md §11 ve §13 (Faz 2 kabulü, Faz 5 SLO). Betikler: `infra/k6/`. Karar: K-104.
> **Bu sayfadaki her sayı ölçülmüştür.** Ölçülmeyen bir şey "ölçülmedi" diye yazılır.

## 1. Ortamın sınırları (sonuçları okumadan önce)

Bu ilk koşum **geliştirme kabında, küçük ölçekte** yapıldı; üretim kapasitesini **göstermez**.

| | Bu koşum | Üretim hedefi (§11) |
|---|---|---|
| Makine | Tek kap, 4 vCPU (Intel Xeon 2,3 GHz), 15 GB RAM | ≥2 API kopyası + yük dengeleyici, ayrı DB sunucusu |
| API | Tek Node.js 22 süreci (`node dist/main.js`, `NODE_ENV=development`) | Birden çok süreç/kopya |
| PostgreSQL | 16, **aynı makinede**, varsayılan ayarlar, PgBouncer yok | Ayrı sunucu + PgBouncer |
| DB bağlantı havuzu | `pg` varsayılanı: **10 bağlantı** (yapılandırılamıyor, bkz. §4) | Ayarlanmış havuz |
| Redis / CDN | Yok (main'de Redis kullanılmıyor; CDN yok) | CDN + Redis önbelleği |
| Yük üreteci | k6 v0.57.0, **API ile aynı makinede** (CPU'yu paylaşıyor) | Ayrı makine(ler) |
| Veri | Boş veritabanı + `seed-loadtest.sql` (1000 `[YÜK TESTİ]` kullanıcısı, 1 birim, 1 hizmet, 1 slot). Eczane/pazar/duyuru tabloları **boş** | Gerçek hacim |
| Kod | `main` @ 4f370ff | |
| Tarih | 2026-12-11 | |

Sonuç: aşağıdaki sayılar **doğruluk** (çift rezervasyon, 5xx) için güçlü, **kapasite** için yalnızca alt sınır fikri verir.
Ana sayfa ölçümü boş tablolarla yapıldığı için gerçek veriyle tekrarlanmalıdır.

## 2. Senaryolar ve sonuçlar

### 2.1 Randevu yarışı — `booking.js` (Faz 2 kabulü: "1000 eşzamanlı denemede çift rezervasyon 0")
1000 farklı vatandaş, 200 eşzamanlı sanal kullanıcıyla **aynı slota** (kapasite 20) aynı anda randevu ister.

| Ölçü | Sonuç |
|---|---|
| İstek | 1000 (264 istek/sn) |
| 201 (randevu oluştu) | **20** |
| 409 (`SLOT_FULL`, temiz "dolu" yanıtı) | 980 |
| 5xx / ağ hatası | **0** |
| Veritabanında BOOKED kayıt / farklı kullanıcı / `booked_count` | **20 / 20 / 20** (kapasite 20) |
| Süre | ort. 692 ms, medyan 657 ms, p90 846 ms, **p95 1,08 s**, en çok 1,37 s |

- **Çift rezervasyon: 0** — kabul ölçütü karşılandı (gerçek PostgreSQL'deki 1000 eşzamanlı entegrasyon testiyle de uyumlu, K-031).
- Betikteki p95 < 1 s eşiği **aşıldı** (1,08 s). Sebep: 1000 isteğin tamamı tek slot satırında sıraya giriyor (kilit) ve
  10 bağlantılık havuz; API ile k6 aynı 4 çekirdeği paylaşıyor. Gerçek açılışta talepler birçok slota dağılır; bu en kötü durumdur.

### 2.2 OTP yoğunluğu — `otp.js`
Sabit hızla farklı numaralara `POST /auth/otp/request` (ConsoleSmsProvider). k6 tek IP'den geldiği için API bu koşumda
`OTP_MAX_PER_IP_PER_HOUR=1000000` ile çalıştırıldı (numara başına sınır varsayılanda kaldı). Yani bu, uç noktanın kendi maliyetini
ölçer; IP sınırının kendisi birim testlerinde doğrulanır.

| Hız | Süre | İstek | Hata/5xx | p95 | En çok |
|---|---|---|---|---|---|
| 50/sn | 30 sn | 1501 | 0 | 4,7 ms | 14 ms |
| 300/sn | 30 sn | 9001 | 0 | 4,8 ms | 89 ms |

`otp_requests` tablosunda 10 502 satır (1501 + 9001): her istek kaydedildi. Gerçek SMS sağlayıcısının gecikmesi ve kotası
**ölçülmedi** (SMS sağlayıcısı henüz seçilmedi). Gerçek sağlayıcıda istek süresi sağlayıcının yanıt süresine bağlı olacaktır.

### 2.3 Ana sayfa yükü — `home.js`
100 eşzamanlı sanal kullanıcı (10 sn artış, 40 sn sabit), her biri saniyede bir: `/home`, `/pharmacies/duty`, `/markets/today`,
`/announcements`, `/emergency-contacts`. **Tablolar boş**, önbellek/CDN yok (her istek API'ye ve DB'ye gider).

| Ölçü | Sonuç |
|---|---|
| İstek | 22 085 (≈398 istek/sn), hata 0 |
| Tüm uçlar | medyan 7,5 ms, p90 47 ms, **p95 67 ms**, en çok 203 ms |
| Yalnızca `/home` | medyan 21 ms, p90 85 ms, **p95 116 ms**, en çok 203 ms |

SLO (önbelleksiz p95 < 400 ms) bu küçük ölçekte ve boş veriyle sağlandı. Gerçek veriyle ve hedef eşzamanlılıkla **ölçülmedi**.

## 3. Ölçülmeyenler (Faz 5'te yapılacak)
- Hedef tepe yük (§11: 2–3 bin istek/sn kısa patlamalar, 3000 eşzamanlı kullanıcı) — bu makinede anlamlı değil.
- Gerçek veriyle ana sayfa (eczane, pazar, duyuru, galeri dolu) ve CDN/ETag etkisi.
- Birden çok API kopyası + PgBouncer; DB'nin ayrı sunucuda olması.
- Gerçek SMS sağlayıcısıyla OTP; push toplu gönderimi (FCM yok).
- Kaos senaryoları (SMS kapalı, DB yavaş, Redis kapalı) — §14.

## 4. Bulgular ve öneriler
1. **Doğruluk tamam:** yarışta çift rezervasyon yok, 5xx yok; dolu slot temiz 409 ile reddediliyor.
2. ~~DB havuzu yapılandırılamıyor~~ → `DATABASE_POOL_MAX` eklendi (K-124, varsayılan 10).
3. Randevu açılışı için §11'deki "sanal kuyruk / hız sınırı" önerisi geçerli: tek slota yığılmada istekler kilitte bekliyor;
   kullanıcıya hızlı "dolu" yanıtı için slot zaten doluysa transaction'a girmeden reddetmek (okuma ile ön kontrol) düşünülebilir.

## 5. Hedef ölçek planı (K-124) — hazır, **henüz koşulmadı**

§11 hedefi: kısa patlamalarda 2–3 bin istek/sn, ~3000 eşzamanlı kullanıcı. Bu makinede (4 vCPU, her şey aynı kapta) anlamlı değil;
betikler ve ortam tarifi hazır, gerçek koşum barındırma seçilince yapılacak.

### 5.1 Ortam (üretime eş hazırlık ortamı)
| | Gereken | Neden |
|---|---|---|
| API | ≥2 kopya, yük dengeleyici arkasında; `NODE_ENV=staging`, `JOBS_ENABLED` yalnız birinde, `ACCESS_LOG=true` | §11 mimari |
| DB | Ayrı sunucu, PgBouncer (transaction modu), `DATABASE_POOL_MAX` × kopya < PgBouncer istemci sınırı | K-104 bulgusu 2 |
| Redis | Açık (`REDIS_URL`): iş kuyruğu + ortak hız sınırı | K-054, K-125 |
| Veri | `npm run demo:seed` (`[DEMO]` içerik: eczane, pazar, duyuru dolu) + `seed-target.sql` | Boş tablo ölçümü yanıltır (§2.3) |
| Yük üreteci | API'den **ayrı** makine(ler); her biri ≤ ~1500 istek/sn; `RPS` makine sayısına bölünür | k6 CPU'yu API ile paylaşmasın |
| İzleme | `/metrics` (K-102) Prometheus'a; DB CPU, bağlantı, kilit bekleme | Darboğazı görmek için |

### 5.2 Senaryolar
| Betik / profil | Yük | Geçme ölçütü |
|---|---|---|
| `target-mix.js` `peak` | 2 dk artış → 5 dk **2500 istek/sn** → 1 dk iniş | okuma ve girişli p95 < 400 ms, p99 < 1 s; hata < %0,5; düşen yineleme ≈ 0 |
| `target-mix.js` `spike` | 1 dk 300/sn → 10 sn'de **3000/sn** → 2 dk → iniş | aynı eşikler; 5xx yok |
| `target-mix.js` `soak` | 60 dk 300/sn | aynı eşikler; bellek/bağlantı sayısı düz kalmalı |
| `booking-open.js` | 3000 vatandaş 10 sn içinde, 300 slot × 5 kişi | her yanıt 201 ya da 409; `verify-booking.sql` hepsi 0; p95 < 1 s (hedef) |
| `otp.js` (ayrı) | Gerçek SMS sağlayıcısı seçilince, sağlayıcının test hesabıyla | 5xx yok; sağlayıcı gecikmesi ölçülür |

Trafik karışımı (K-124, varsayım): ana sayfa %30, eczane %15, pazar %12, duyuru %10, uygulama ayarı %8, acil numara/etkinlik %4'er,
kesinti %3, mahalle %2; girişliyse `/me` %3, randevularım %4, bildirimlerim %3.

### 5.3 Betiklerin bu kapta doğrulanması (2026-12-17) — **kapasite ölçümü değildir**
Amaç yalnızca betiklerin ve verinin doğru çalıştığını görmek. Aynı 4 vCPU'da aynı anda bir OWASP ZAP taraması da koşuyordu;
süreler bu yüzden **anlamsızdır** ve rapora sonuç olarak alınmamalıdır.

| Betik | Yük | Sonuç |
|---|---|---|
| `target-mix.js` `smoke` (OTP payı 2) | 20 istek/sn, 30 sn, 599 istek | hata 0, tüm denetimler geçti |
| `booking-open.js` | 3000 vatandaş / 10 sn, 300 slot × 5 = 1500 yer | 1500 randevu, kalan 1438 vatandaş temiz 409 aldı, 5xx 0; `verify-booking.sql`: fazla dolu slot **0**, sayaç uyuşmazlığı **0**, iki randevulu kişi **0** |

Bu koşumda `booking-open.js` p95 eşiği (1 s) aşıldı (ZAP ile paylaşılan CPU, 20 bağlantılık havuz, tek kopya): hedef ortamda tekrarlanmalı.

## 6. Nasıl koşulur
`infra/k6/README.md`.
