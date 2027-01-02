# Kararlar Günlüğü

> CLAUDE.md §0.4: Emin olunmayan iş kararlarında varsayım yapılır, buraya yazılır ve ilerlenir.
> **Durum:** ✅ Kesin · 🟡 Varsayım (teyit bekliyor) · 🔴 Açık (karar verilmedi)

| ID | Tarih | Konu | Durum |
|---|---|---|---|
| K-001 | 2026-12-07 | Monorepo: npm workspaces | ✅ |
| K-002 | 2026-12-07 | Backend sürümleri: NestJS 11, Prisma 7, TypeScript 5.9 | ✅ |
| K-003 | 2026-12-07 | CI dosyaları `.github/workflows/` altında | ✅ |
| K-004 | 2026-12-07 | Coğrafi veri: şimdilik lat/lng, PostGIS ilk mekânsal sorguyla | ✅ |
| K-005 | 2026-12-07 | OTP saklama: HMAC-SHA256 + gizli pepper | ✅ |
| K-006 | 2026-12-07 | OTP hız limiti: geçici olarak veritabanı sayımı | 🟡 |
| K-007 | 2026-12-07 | Yenileme jetonu: opak, döndürmeli, aile bazlı iptal | ✅ |
| K-008 | 2026-12-07 | Giriş yalnızca Türkiye cep numarası (+905…) | 🟡 |
| K-009 | 2026-12-07 | Hosting sağlayıcısı | 🔴 |
| K-010 | 2026-12-07 | Token saklama: Android Keystore AES-GCM, iOS Keychain | ✅ |
| K-011 | 2026-12-07 | Mobil: applicationId/bundle id, Gradle wrapper, sürüm sabitleri | 🟡 |
| K-012 | 2026-12-07 | Renk paleti: doğa paleti, belediye logosu yok | 🟡 |
| K-013 | 2026-12-07 | SMS sağlayıcısı ve maliyet | 🔴 |
| K-014 | 2026-12-07 | 18 yaş altı kullanıcılar | 🟡 |
| K-015 | 2026-12-07 | Sağlık uçları `/api/v1` öneki dışında | ✅ |
| K-016 | 2026-12-07 | Test katmanları: in-memory e2e şimdi, Testcontainers Faz 1 | ✅ |
| K-017 | 2026-12-07 | Randevu verilecek birimler (envanter taslağı) | 🟡 |
| K-018 | 2026-12-07 | Nöbetçi eczane kaynağı ve izin yolu | 🟡 |
| K-019 | 2026-12-07 | Nesne depolama (MinIO) | 🟡 |
| K-020 | 2026-12-07 | Personel girişi vatandaş OTP'sinden ayrı | ✅ |
| K-021 | 2026-12-07 | iOS kapsamda: Kotlin Multiplatform + Compose Multiplatform, iOS CI'da derlenir | ✅ |
| K-022 | 2026-12-07 | App Store yayın hesabı ve iOS'u cihazda deneme (Mac) | 🔴 |
| K-023 | 2026-12-07 | Kütüphane: Koha'ya API ile bağlan, masa rezervasyonu için sağlayıcıyı sor | 🟡 |
| K-024 | 2026-12-07 | Acil durumda yalnızca 112 gösterilir | ✅ |
| K-025 | 2026-12-07 | Tasarım sistemi: sistem fontu, sabit palet, durum tonları, kontrast testi | 🟡 |
| K-026 | 2026-12-07 | Yetkilendirme: rota bazlı `CitizenAuth`/`StaffAuth`, rol DB'den her istekte, birim kapsamı `staff_members` | ✅ |
| K-027 | 2026-12-07 | Gerçek PostgreSQL testleri: suite başına geçici veritabanı (`TEST_DATABASE_URL`), Testcontainers yerine | ✅ |
| K-028 | 2026-12-07 | Hesap silme: numara hemen serbest, 30 gün sonra anonimleştirme; saklama işi uygulama içi + DB kilidi | 🟡 |
| K-029 | 2026-12-07 | Bildirim tercihleri: bilgilendirme konuları varsayılan KAPALI, hizmet bildirimleri AÇIK, acil her zaman | 🟡 |
| K-030 | 2026-12-07 | Panel girişi: argon2id, zorunlu TOTP (RFC 6238, şifreli sır), 10 kurtarma kodu, 5 hatada 15 dk kilit | ✅ |
| K-031 | 2026-12-07 | Randevu: korumalı tek UPDATE ile kapasite, kullanıcı başına advisory lock, Idempotency-Key zorunlu; varsayılan kurallar | 🟡 |
| K-032 | 2026-12-07 | Push: `PushSender` soyutlaması (şimdilik log), FCM Firebase projesi açılınca; telefonla randevuda minimal hesap | 🟡 |
| K-033 | 2026-12-07 | Kütüphane: kaynak başına zaman aralığı rezervasyonu, PostgreSQL exclusion constraint, kurallar tabloda | 🟡 |
| K-036 | 2026-12-08 | Bildirim merkezi: hedefli kampanya, kategori → bildirim tercihi, 500'lük sayfalar, satır kilidiyle sahiplenme, kaldığı yerden devam | 🟡 |
| K-034 | 2026-12-08 | "Tüm cihazlardan çıkış": `POST /auth/logout-all` vatandaşın tüm yenileme jetonlarını iptal eder | ✅ |
| K-039 | 2026-12-08 | e-Devlet hazırlığı: `AuthProvider` arayüzü, SMS OTP onun ilk uygulaması; TC kimlik no saklanmaz (anahtarlı özet) | 🟡 |
| K-040 | 2026-12-07 | Uygulama yapılandırması: sürüm/bakım/bayrak; bozuk değer istemciyi kilitlemez | ✅ |
| K-041 | 2026-12-07 | Şikayet çekirdeği: yıllık atomik takip no, Idempotency-Key, günlük sınır, durum akışı, CAS | 🟡 |
| K-042 | 2026-12-07 | Şikayet metni ön denetimi: ağır küfür + kişisel veri işaretler, reddetmez | 🟡 |
| K-043 | 2026-12-07 | Benzer bildirim (150 m, 14 gün, kişisel bilgisiz) ve "Ben de yaşıyorum" | 🟡 |
| K-044 | 2026-12-07 | Şikayet paneli yetkileri, moderasyon kuyruğu, birleştirme | 🟡 |
| K-045 | 2026-12-07 | SLA yükseltme (müdür → yönetim), 14 günde otomatik kapanış, yanıt şablonları | 🟡 |
| K-046 | 2026-12-07 | Şikayet fotoğrafları: bayt doğrulama, EXIF/GPS temizliği, özel S3 | 🟡 |
| K-047 | 2026-12-07 | Şikayet raporları ve kişisel verisiz CSV | 🟡 |
| K-048 | 2026-12-07 | Vatandaş adına şikayet girişi (telefon / yüz yüze), hesap açılmaz | 🟡 |
| K-049 | 2026-12-08 | KVKK × şikayet: dışa aktarmada şikayetler; anonimleştirmede kayıt kalır, kişi bağı ve kendi yazdıkları silinir | 🟡 |
| K-035 | 2026-12-08 | Panel gösterge özeti: "bugün" anlık görüntüsü, birim kapsamlı; uzun dönem istatistik şikayet raporlarında | ✅ |
| K-038 | 2026-12-08 | Randevu raporları: haftalık (Pzt–Paz) / aylık, slot gününe göre sayım, yalnız toplamlar; bağımlılıksız XLSX | 🟡 |
| K-037 | 2026-12-08 | Kütüphane etkinlikleri: kontenjan + bekleme listesi, etkinlik satırı kilidiyle sayım, ilk sığan terfi, ayrı QR | 🟡 |
| K-050 | 2026-12-08 | Eczane verisinde elle düzeltme: kaynak verisi kaynağındır, personel nöbeti devralır | ✅ |
| K-051 | 2026-12-08 | Yerel bilgi uçları: pazar takvimi kuralları, duyuru sırası ve mahalle süzmesi | 🟡 |
| K-052 | 2026-12-08 | Ana sayfa özeti tek istekte; bölüm bozulursa diğerleri gelir; en yakın eczane telefonda sıralanır | ✅ |
| K-053 | 2026-12-08 | Yerel bilgi depoları gerçek PostgreSQL'de test edilir; duyuru hedefi boş dizi varsayılanlı | ✅ |
| K-054 | 2026-12-08 | Zamanlanmış işler: BullMQ (Redis) + DB advisory kilidi; Redis yoksa/çökükse süreç içi zamanlayıcı | 🟡 |
| K-060 | 2026-12-08 | Mobil çevrimdışı önbellek: herkese açık listeler için JSON (Room Faz 2-3'te) | 🟡 |
| K-061 | 2026-12-08 | Mobil saat dilimi: kotlinx-datetime + Android desugaring | ✅ |
| K-062 | 2026-12-08 | Hata ekranında "Telefonla ulaşın" → doğrulanmış numaralar listesi | 🟡 |
| K-063 | 2026-12-08 | Mobil oturum: tek seferde yenileme, "Tüm cihazlardan çıkış" için API ucu eksik (K-034 + K-093 ile kapandı) | ✅ |
| K-064 | 2026-12-08 | Şikayet offline kuyruğu: güvenli depoda, aynı Idempotency-Key ile yeniden gönderim | 🟡 |
| K-070 | 2026-12-08 | Panel oturumu: jetonlar yalnızca panel sunucusunda (httpOnly çerez + `/bff/*`), CSRF, tek seferde yenileme | ✅ |
| K-071 | 2026-12-08 | Panel iskeleti: rol bazlı menü API rol listeleriyle aynı, `/bff/api` yalnızca `/admin/*` (oturum uçları hariç) | ✅ |
| K-072 | 2026-12-08 | Panel personel/rol yönetimi ve denetim kaydı ekranı: API rol tavanını formda uygula, gizli bilgiyi bir kez göster | ✅ |
| K-073 | 2026-12-08 | Panel nöbetçi eczane düzeltme ekranı: gün bazlı nöbet listesi, saatler Türkiye saatiyle, kaynak kayıtları salt okunur | ✅ |
| K-074 | 2026-12-08 | Panel randevu masası: günlük liste, okuyucuyla/kodla check-in, gelmedi, birim iptali, telefonla randevu (Idempotency-Key) | ✅ |
| K-075 | 2026-12-11 | Panel randevu ayarları: birim (yönetici), hizmet + kurallar, haftalık plan editörü, saatleri aç, onaylı kapanış | ✅ |
| K-093 | 2026-12-11 | Mobil "Tüm cihazlardan çıkış": onaylı düğme, başarıda normal çıkış temizliği, hatada bu cihaz açık kalır | ✅ |
| K-065 | 2026-12-08 | Mobil konum: yalnızca istenince tek seferlik, izin ilk kullanımda | 🟡 |
| K-068 | 2026-12-08 | Şikayet fotoğrafları: cihazda küçültme + EXIF silme, izinsiz seçiciler, kuyrukta dosya | 🟡 |
| K-067 | 2026-12-08 | Mobil kütüphane: birim bulma, saat seçenekleri, koltuk haritası | 🟡 |
| K-069 | 2026-12-08 | Mobil kütüphane girişi: QR'ı görevli okutur, telefonda zaman penceresi ve canlı durum; ana sayfa doluluk kartı | 🟡 |
| K-066 | 2026-12-08 | Takvime ekle: sistemin etkinlik ekranı, takvim okuma izni yok | ✅ |
| K-090 | 2026-12-08 | Mobil "Verilerimi indir": sunucu JSON'u, kullanıcının seçtiği yere kaydetme (izinsiz) | 🟡 |
| K-091 | 2026-12-08 | Mobil push: Firebase depoya girmeden derleme özellikleriyle; izin yalnızca dokununca; POST /devices eşitleme | 🟡 |
| K-152 | 2026-12-17 | Derin bağlantı: bildirime dokununca ve `kestelim://` ile ilgili ekran; yalnızca ekran açar, kimlikler doğrulanır | 🟡 |
| K-094 | 2026-12-11 | Mobil güvenlik: hassas ekranlarda ekran görüntüsü/uygulama değiştirici koruması, bütünlük doğrulaması için yalnızca arayüz | 🟡 |
| K-092 | 2026-12-08 | Mobil "Büyük yazı" (sistem ölçeğine ×1,3, en çok %200) ve "Yaşlı modu" (4 büyük düğme), girişsiz | 🟡 |
| K-095 | 2026-12-11 | Erişilebilirlik denetimi: Compose UI testleri yalnızca test için JVM hedefinde; etiket + 48dp kuralı, %100/%200 yazı | 🟡 |
| K-139 | 2026-12-17 | Erişilebilirlik denetimi kalan ekranlara genişletildi (eczane, pazar, acil, muhtar, duyuru, etkinlik, randevu, kütüphane, şikayetlerim); elle denetim listesi | 🟡 |
| K-080 | 2026-12-08 | Panel içerik yönetimi API'si | 🟡 |
| K-081 | 2026-12-08 | Şikayet fotoğrafı: arka planda virüs taraması ve küçük resim | 🟡 |
| K-082 | 2026-12-08 | Şikayet bildirimleri: push + uygulama içi "yeni" işareti | 🟡 |
| K-100 | 2026-12-11 | Yetki envanteri ve IDOR taraması | ✅ |
| K-101 | 2026-12-11 | HTTP sertleştirme: başlıklar, CORS, gövde sınırı, önbellek, log maskeleme | ✅ |
| K-102 | 2026-12-11 | Gözlemlenebilirlik: /metrics, erişim logu, istek kimliği, hata izleme kapısı | ✅ |
| K-103 | 2026-12-11 | Panel için API sözleşmesi: yanıt şemaları, tek personel ucu, gerçek istemci IP'si | ✅ |
| K-104 | 2026-12-11 | Yük testi: k6 betikleri ve ilk küçük ölçekli koşum | ✅ |
| K-105 | 2026-12-11 | Yedekleme: pg_dump + age (açık anahtar), 30 gün saklama, haftalık geri dönüş tatbikatı | ✅ |
| K-106 | 2026-12-11 | Bağımlılık taraması: üretim ağacında yüksek/kritik bulgu 0 kuralı | 🟡 |
| K-107 | 2026-12-11 | Demo verisi: etiketli, kişisiz, eczanesiz | ✅ |
| K-108 | 2026-12-11 | Kütüphane kurallarının herkese açık özeti | ✅ |
| K-109 | 2026-12-11 | Panel randevu yönetimi için eksik uçlar (panel K-075) | ✅ |
| K-076 | 2026-12-11 | Panel şikayet gelen kutusu ve kayıt ekranı: süzgeç adreste, SLA metinle, durum/yanıt/iç not/atama, müdüre moderasyon/öncelik/birleştirme | ✅ |
| K-096 | 2026-12-11 | Ana ekran widget'ı: Android Glance; karar ve metin ortak kodda, anlık görüntü JSON; iOS yalnızca veri katmanı | 🟡 |
| K-077 | 2026-12-17 | Panel şikayet araçları: vatandaş adına kayıt (Idempotency-Key), personel fotoğrafı, rapor + CSV, yanıt şablonu yönetimi | ✅ |
| K-078 | 2026-12-17 | Panel kütüphane görevlisi: günün listesi + kapıda karekod/kod girişi, toplu masa ekleme, pasife alma, kurallar + sınav dönemleri | ✅ |
| K-140 | 2026-12-17 | Panel içerik yönetimi: pazar, duyuru, acil numara, muhtar, galeri; kaynak + kontrol günü formda zorunlu, bildirim geri alınamaz uyarısı | ✅ |
| K-141 | 2026-12-17 | Panel randevu ayarları K-109 uçlarına bağlandı: kapanış listesi/kaldırma, tek hizmet okuma, `SERVICE_NAME_TAKEN` | ✅ |
| K-142 | 2026-12-17 | Panel Faz 4 içerik ekranları: etkinlik, harita noktası, çöp günleri, kesinti, anket; geri alınamaz adımlar onaylı ve metinle açıklı | ✅ |
| K-143 | 2026-12-18 | Panel kayıp/bulunan moderasyon ekranı: onay bekleyen/bildirilen sekmeleri, onay, ret, kaldır, bildirimleri kapat | ✅ |
| K-144 | 2026-12-18 | Panel kütüphane etkinlikleri ekranı: kontenjan, bekleme listesi, kayıtlar, girişte QR, iptal | ✅ |
| K-145 | 2026-12-18 | Panel bildirim merkezi ekranı: role göre alıcı seçimi, önce erişim önizlemesi, zamanlama, gönderim raporu, durdur | ✅ |
| K-146 | 2026-12-18 | Panel raporlar ekranı: randevu + kütüphane kullanımı (hafta/ay/aralık), Excel/CSV, şikayet memnuniyeti | ✅ |
| K-147 | 2026-12-18 | Panel pazar kuralı, pazar istisnası ve çöp günü yerinde düzenleme | ✅ |
| K-148 | 2026-12-18 | Panel erişilebilirlik ve klavye denetimi: tüm ekranlarda otomatik e2e, bulunan sorunlar düzeltildi | ✅ |
| K-079 | 2026-12-17 | Panel ana sayfası: günün özeti (`/admin/dashboard/summary`), ilgilenilecekler, memnuniyet; içerik editörü için hızlı erişim | ✅ |
| K-097 | 2026-12-17 | Mobil etkinlikler: liste + ayrıntı çevrimdışı, durum telefonda hesaplanır, girişli "Hatırlat" (1 sa / 3 sa / 1 gün) | 🟡 |
| K-098 | 2026-12-17 | Mağaza hazırlığı: tek sürüm dosyası (Android + iOS), imzasız AAB/APK; imzalama kullanıcıda | 🟡 |
| K-153 | 2026-12-17 | Mobil performans: soğuk açılış/bellek ölçüm betiği (adb), önerilen hedefler, koddan görülen riskler (`docs/PERFORMANS.md`) | 🟡 |
| K-083 | 2026-12-11 | Etkinlikler API'si | 🟡 |
| K-084 | 2026-12-17 | Harita ve önemli yerler (POI) | 🟡 |
| K-085 | 2026-12-17 | Çöp toplama ve temizlik günleri | 🟡 |
| K-086 | 2026-12-17 | Kesinti bildirimleri | 🟡 |
| K-087 | 2026-12-17 | Anketler ve gizli oy | 🟡 |
| K-088 | 2026-12-17 | Kayıp / bulunan ilanları (moderasyon, fotoğraf, KVKK) | 🟡 |
| K-089 | 2026-12-17 | Hemşehri Objektifi fotoğraf yarışması (gönderim, moderasyon, oylama, sonuç) | 🟡 |
| K-120 | 2026-12-17 | Hemşehri / esnaf rehberi (kategori + işletme, kaynaklı kayıt, panelden yönetim) | 🟡 |
| K-122 | 2026-12-17 | Panel için eksik uçlar: birim ekibi listesi, zaman çizelgesinde personel adı, OTP isteğinde uygulama bütünlük jetonu | 🟡 |
| K-123 | 2026-12-17 | OWASP ZAP taraması: üç kimlikle otomasyon planı, doğrulanmış yüksek bulgu 0; NUL bayt girdisi artık 400 | 🟡 |
| K-124 | 2026-12-17 | Hedef ölçek yük testi hazırlığı: açık model trafik karışımı, randevu açılış anı, DB havuz ayarı | 🟡 |
| K-125 | 2026-12-17 | Redis ortak hız sınırı: atomik Lua sayaç, anahtarda kişisel veri yok; Redis yoksa OTP'de DB sayımı, panel girişinde süreç içi | ✅ |
| K-126 | 2026-12-17 | Kayıp/bulunan "bildir": kişi başına bir bildirim, 3 farklı bildirimde ilan incelemeye alınır, bildiren gizli | 🟡 |
| K-127 | 2026-12-18 | Yarışma fotoğrafını galeriye alma: ayrı isteğe bağlı galeri izni, sonuçtan sonra tek adım, hesap silinince galeriden kalkar | 🟡 |
| K-128 | 2026-12-18 | KVKK taslakları (saklama/imha, envanter, kapsamlı aydınlatma 2.0) koddaki gerçek duruma göre; RUNBOOK olay süreci ve ihlal (72 saat) | 🟡 |
| K-129 | 2026-12-18 | Kapsam raporundan test boşlukları: personel sıfırlama/kilit, kütüphane paneli IDOR, birim/hizmet düzenleme, slot üretim işi; iki hata düzeltildi | ✅ |
| K-110 | 2026-12-18 | Süresi dolmuş yenileme jetonu satırları süre bitiminden 30 gün sonra silinir (çalınma tespiti korunur), `expires_at` dizini, parçalı silme | ✅ |
| K-121 | 2026-12-17 | Vefat ilanları: yalnızca altyapı, varsayılan KAPALI, belediye onay bayrağı | 🟡 |
| K-130 | 2026-12-17 | Mobil harita/önemli yerler: liste + ayrıntı, süzgeç ve "en yakın" telefonda, harita için platform uygulaması | 🟡 |
| K-131 | 2026-12-17 | Mobil "Mahallem" + çöp toplama günleri: mahalle telefonda (ilk seferde profilden), 14 gün, mahalle başına çevrimdışı kopya | 🟡 |
| K-132 | 2026-12-17 | Mobil kesintiler: Mahallem + ilçe geneli (anahtarla tümü), durum telefonda, ana sayfada süren ve bugün başlayacak kesintiler | 🟡 |
| K-133 | 2026-12-17 | Mobil anketler: Mahallem süzgeci, telefonda oy pusulası denetimi, sunucu hata kodları metne, sonuçlar yalnız kapanınca | 🟡 |
| K-134 | 2026-12-17 | Mobil kayıp/bulunan ilanları: liste + ayrıntı + ilan ver (≤3 fotoğraf, Idempotency-Key) + İlanlarım; telefon yalnız istenince ve girişle | 🟡 |
| K-135 | 2026-12-17 | Mobil çok dilli altyapı: Compose kaynakları + uygulama içi dil seçimi, varsayılan Türkçe, EN iskeleti, çeviri tutarlılık testi | 🟡 |
| K-136 | 2026-12-17 | Mobil nöbetçi eczane "Bana en yakın": tek seferlik konum, nöbette olanlar önce, grupta mesafeye göre | 🟡 |
| K-137 | 2026-12-17 | Mobil görseller: Coil 3 (Apache-2.0), manzara galerisi + kayıp/bulunan fotoğrafları uygulama içinde, görsel istemcisinde jeton yok | 🟡 |
| K-138 | 2026-12-17 | Mobil etkileşimli harita (MapLibre) şimdilik yok: liste + telefonun harita uygulaması; eklenme koşulları (karo kaynağı, boyut, iOS denemesi) | 🟡 |
| K-150 | 2026-12-17 | Mobil İngilizce çeviri tamamlandı (584/584 anahtar); sunulan dillerde eksik anahtar testi | 🟡 |
| K-151 | 2026-12-17 | Faz 4 ekranlarında çevrimdışı / hata / boş durumları gözden geçirildi; her biri için UI testi | 🟡 |
| K-111 | 2026-12-18 | Sorgu incelemesi (bir yıllık sentetik veri, EXPLAIN ANALYZE): 5 dizin + günlük liste sorgusu; pg_trgm | ✅ |
| K-112 | 2026-12-18 | Gözlemlenebilirlik 2: hazırlıkta yalnız DB karar verir + kapanışta boşaltma; iş ve veri kaynağı ölçüleri; erişim logunda kitle; alarm kuralları | ✅ |
| K-113 | 2026-12-18 | Yedek kapsamı ve tatbikat: fotoğraflar için sürümleme+çoğaltma, geri yüklemede izleme eklentisi atlanır, `media:verify` | ✅ |
| K-114 | 2026-12-18 | KVKK silme günlüğü veritabanı dışında (nesne deposu, 40 gün); geri yüklemeden sonra silmeler yeniden uygulanır | ✅ |
| K-115 | 2026-12-18 | Randevu/kütüphane ziyaret puanı (1–5, yorumsuz, 14 gün) ve panel memnuniyet eğilimi (dönem, birim, kategori) | ✅ |
| K-116 | 2026-12-18 | Çöp toplama istisnası için PATCH (oluşturma kurallarıyla aynı, çakışma denetimi, denetim kaydı) | ✅ |
| K-117 | 2026-12-18 | Kütüphane etkinliği için personel tek okuma ucu (yaş sınırı yok, duruma göre kayıt sayıları) | ✅ |
| K-118 | 2026-12-18 | Kayıp/bulunan panel listesinde mahalle süzgeci serviste uygulanır (önceden yok sayılıyordu) | ✅ |
| K-119 | 2026-12-18 | Panelde vatandaş arama ucu yapılmadı (KVKK: amaç dışı toplu sorgulama, yetki genişlemesi); kişi hedefli bildirim randevu/şikayet bağlamından | ✅ |
| K-149 | 2026-12-18 | Panel durum taraması: tüm ekranlarda boş / API hatası / bağlantı kopması / bulunamadı e2e; okunamayan yardımcı liste "yok" gibi görünmez (`PartialDataNotice`) | ✅ |
| K-160 | 2026-12-18 | Panel memnuniyet eğilimi ekranı (`/reports/satisfaction`): hafta/ay, birim kapsamı, grafik + tablo, 5'ten az puanda "az veri" | ✅ |
| K-161 | 2026-12-18 | Panelde çöp toplama istisnası yerinde düzenlenir (`PATCH /admin/waste-exceptions/{id}`); silip yeniden ekleme yok | ✅ |
| K-162 | 2026-12-18 | Panel kütüphane etkinlik ayrıntısı tek okuma ucundan (`GET /admin/library/events/{id}`): 30 günden eski etkinlik açılır, duruma göre kayıt sayıları | ✅ |
| K-163 | 2026-12-18 | Panel kayıp/bulunan listesinde mahalle süzgeci (API K-118 ile serviste uygulanıyor) | ✅ |
| K-170 | 2026-12-18 | Personel oturumu sertleştirmesi: parola/2FA sıfırlamada erişim jetonu anında ölür, geçici parola sunucuda zorunlu, kilit her gizli adımda | ✅ |
| K-171 | 2026-12-18 | HTTP politika denetimi: önbellek/yazma freni envanteri testi, hesap başına hız sınırı (ek bilgi, cihaz kaydı, veri indirme) | 🟡 |
| K-172 | 2026-12-18 | Yerel `make verify`: CI'ın API adımları + OpenAPI sözleşmesi güncellik kontrolü, CI'a bağımlı olmadan | ✅ |
| K-173 | 2026-12-18 | Sözleşme testleri: gerçek yanıtlar OpenAPI şemasıyla birebir; şemasız JSON uçları yalnızca küçülebilen listede | ✅ |
| K-180 | 2026-12-21 | Mobil yeni yön: içerik, bilgi mimarisi ve görsel dil yalnızca kestel.bel.tr'den türetilir; API/panel durdu, eski ekranlar silinmez | ✅ |
| K-181 | 2026-12-21 | Site analizi bulguları: nöbetçi eczane üçüncü taraf iframe, istek formu ulakBEL iframe'i; ilk dalga kapsamı | 🟡 |
| K-182 | 2026-12-21 | İstek ve Öneri: varsayılan gönderim uygulama içi tarayıcıda sitenin sayfası; canlı siteye otomatik POST yok; belediye izniyle adapter (`TODO(İZİN)`) | ✅ |
| K-183 | 2026-12-21 | Marka varlıkları tek pakette (yer tutucu); "resmî uygulama değildir" ibaresi korunur; mağaza hazırlığı yapılmaz | ✅ |
| K-184 | 2026-12-21 | Mobil içerik katmanı: siteden okuma adapter'ı (ayrıştırıcılar + nazik getirici + önbellek); eczane/zabıta ayrıştırılmaz | ✅ |
| K-185 | 2026-12-21 | Mobil web teması ve ekran grubu: site CSS jetonları, 5 sekme, eski ekranlar yerinde; varsayılan giriş `AppEdition.WEB` | 🟡 |
| K-186 | 2026-12-21 | Uygulama içi tarayıcı: izin listeli adresler; Custom Tabs / SFSafariViewController köprüsü kalan iş (K-191 ile yazıldı) | ✅ |
| K-187 | 2026-12-21 | Web ekran grubu: site görünümüne yakın arayüz (K-189 ile yenilendi) | ✅ |
| K-188 | 2026-12-21 | Siteye sadakat: menü adı ve sırası sitenin alt bilgi menüsünden | ✅ |
| K-189 | 2026-12-22 | Mobil web arayüzü yeniden tasarlandı: sitenin telefon görünümüne göre düzen, PT Sans yazı tipi, kenar boşlukları | ✅ |
| K-190 | 2026-12-22 | Haber, duyuru ve imar planı ayrıntısı uygulama içinde okunur; haberlerde sayfalama; ödeme adresi siteden okunur | ✅ |
| K-191 | 2026-12-22 | Uygulama içi tarayıcı köprüleri: Android Custom Tabs, iOS SFSafariViewController | 🟡 |
| K-192 | 2026-12-22 | Menüdeki site sayfaları uygulama içinde: tek genel sayfa okuyucu | ✅ |
| K-193 | 2026-12-22 | Sitenin kendi araması, arama panelinde "Hızlı Menü", kaynak satırı kalktı; iki dal birleşti | ✅ |
| K-194 | 2026-12-22 | Görseller tam ekran açılır, yakınlaştırılır; haber galerisi küçük kareler | ✅ |
| K-195 | 2026-12-22 | Gerçek cihaz denemesi: yayın derlemesi emülatörde, iOS simülatörde gezilir; gereksiz izinler kalktı | 🟡 |
| K-196 | 2026-12-22 | Belediye amblemi deneme sürümünde kullanılır; yazılı izin gelmeden mağazaya çıkmaz | 🟡 |
| K-197 | 2026-12-22 | Site banner fotoğrafı, kutulu menüler, arama kutusu, ilk açılış tanıtımı, paylaşma | ✅ |

---

### K-001 — Monorepo: npm workspaces ✅
pnpm/turbo yerine Node ile gelen npm workspaces seçildi. Ek araç kurulumu yok, tek `package-lock.json`.
Mobil uygulama (`apps/mobile`) Gradle ile ayrı derlenir. Derleme süreleri sorun olursa Turborepo eklenebilir.

### K-002 — Backend sürümleri ✅
- **NestJS 11** (12.x yayımlanmış durumda). 11 bilinen ve kararlı API'ye sahip. 12'ye geçiş Faz 1 sonunda, değişiklik notları incelenerek yapılacak.
- **Prisma 7** + `@prisma/adapter-pg` (sürücü adaptörü). `url`, `prisma.config.ts`'te. İstemci `src/generated/prisma`'ya üretilir ve repoya girmez.
- **TypeScript 5.9** sabit. TS 7 (yerel derleyici) NestJS'in `emitDecoratorMetadata` ihtiyacıyla doğrulanana kadar beklenir.
- **Node 24 LTS** (CI), yerelde 24+.
- Dependabot NestJS 12 ve TypeScript 7 ana sürümlerini önermez (`.github/dependabot.yml` ignore). Geçiş bilinçli yapılır. Mobil Gradle güncellemeleri tek grup PR'da gelir (K-021).
- Çalışma zamanı Node 24 (`.nvmrc`, `engines`). `@types/node` ana sürümü çalışma zamanıyla aynı tutulur; Dependabot daha yeni ana sürümü önermez (PR #30 kapatıldı).
  Node 26'ya geçiş ayrı bir karar olur (hosting sağlayıcısının desteğiyle birlikte, K-009).
- npm 11, paketlerin kurulum betiklerini onaysız çalıştırmıyor (`prisma`, `@prisma/engines`, `@parcel/watcher`, `@scarf/scarf`). Derleme ve testler bunlarsız çalışıyor. Bilinçli olarak onaylanmadı.

### K-003 — CI konumu ✅
GitHub Actions yalnızca `.github/workflows/` okur. Brief'teki `infra/ci/` yardımcı betikler ve açıklama için kullanılır.

### K-004 — Coğrafi veri ✅
Faz 1 tabloları `lat/lng` (double) tutar. PostGIS ilk mekânsal sorguyla gelir: Faz 3'te yinelenen şikayet
tespiti (yakınlık). Kurulumda eklenti ayrı bir şemaya (`extensions`) alınır. PostGIS'in `public` şemasına
koyduğu `spatial_ref_sys` tablosu Prisma'nın sapma (drift) kontrolünü bozuyor. Bu yüzden dev/CI şimdilik düz `postgres:16` kullanır.

### K-005 — OTP saklama ✅
6 haneli kodun yalnızca 10⁶ olasılığı var. Düz SHA-256 veritabanı sızarsa saniyeler içinde kırılır.
Bu yüzden `HMAC-SHA256(OTP_PEPPER, telefon:kod)` kullanılır. Pepper yalnızca ortam değişkeninde/secret manager'dadır.
Deneme sayacı karşılaştırmadan **önce** tek bir koşullu `UPDATE` ile artırılır. Böylece paralel tahminler 5 sınırını aşamaz (test edildi).

### K-006 — OTP hız limiti 🟡
Numara başına 5/saat ve IP başına 20/saat sınırı şimdilik `otp_requests` tablosundan sayılıyor. Yoğun eşzamanlılıkta
birkaç istek fazla geçebilir. **Faz 1:** Redis'te atomik sayaç (kayan pencere) + Play Integrity risk skoru.
IP başına 20 değeri CGNAT (mobil operatörler aynı IP'yi paylaşır) nedeniyle sahada ayarlanacak.

### K-007 — Yenileme jetonu ✅
256-bit opak jeton, SHA-256 özetiyle saklanır, her kullanımda döndürülür. Döndürülmüş bir jeton tekrar gelirse
çalınma kabul edilir ve tüm aile iptal edilir. **İstemci kuralı:** yenileme aynı anda tek istekle yapılır (docs/API.md).
Erişim jetonu HS256 JWT, 15 dk. Panel ve vatandaş için ayrı anahtar/issuer Faz 1'de değerlendirilecek.

### K-008 — Yalnızca TR cep numarası 🟡
SMS maliyeti ve kötüye kullanım riski nedeniyle v1'de yalnızca `+905XXXXXXXXX` kabul edilir. Yabancı numaralı
sakinler için (ör. yabancı uyruklu yurttaşlar) ihtiyaç belediyeyle teyit edilecek.

### K-009 — Hosting 🔴
Gereksinim: **Türkiye'de veri merkezi** (KVKK, kamu algısı), yönetilen PostgreSQL veya yedekli VM,
S3 uyumlu depolama, Türkiye'de CDN noktası. Adaylar teklif/SLA karşılaştırmasıyla belirlenecek
(ör. Türk Telekom ve Turkcell bulut hizmetleri, yerli veri merkezleri). Bütçe kullanıcıdan/belediyeden bekleniyor.
Bu karar verilene kadar mobil uygulamanın `staging/release` adresleri (Android derleme türleri, iOS `ContentView.swift`) `*.invalid` yer tutucusudur.

### K-010 — Token saklama ✅
Ortak kod yalnızca `KeyValueStore` arayüzünü görür (`SecureTokenStore`, `commonMain`).
- **Android:** `EncryptedSharedPreferences` (androidx.security-crypto) kullanımdan kaldırıldı. Yerine Android Keystore'da
  dışa aktarılamayan AES-256-GCM anahtarı + SharedPreferences kullanılır. Anahtar geçersizleşirse jeton okunamaz ve
  kullanıcı yeniden giriş yapar. `allowBackup=false` ve yedekleme kuralları her şeyi dışlar.
- **iOS:** Keychain, `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` (iCloud Anahtar Zinciri'ne ve başka cihaza geçmez).
  Keychain öğeleri uygulama silinince kalır. Bu yüzden kurulumdan sonraki ilk açılışta (NSUserDefaults'ta kurulum kimliği yoksa) eski jetonlar silinir. Test edildi.

### K-011 — Mobil yapı kararları 🟡
- `applicationId` ve iOS bundle id `app.kestelim` geçici. Mağazalara ilk yüklemeden önce alan adı/marka kararına göre kesinleşmeli (sonradan değiştirilemez).
- Gradle wrapper repoda: `apps/mobile/gradlew` (8.14.3 ile başladı, 2026-12-08'de 9.9.3). Yerelde JDK 17 olmadığı için CI'da üretildi.
  `gradle-wrapper.jar`'ın SHA-256'sı Gradle'ın yayımladığı değerle eşleşiyor. Dağıtım `distributionSha256Sum` ile sabit.
  CI her koşuda wrapper'ı doğrular (`validate-wrappers`). Xcode derleme betiği de wrapper'ı kullanır.
- Sürümler K-021'de. Güncellemeler Dependabot PR'ları ile, Android ve iOS CI'ı yeşilse alınır.
- **Bu ortamda mobil uygulama derlenmez.** Doğrulama CI'da (Android: Linux, iOS: macOS) ya da Android Studio/Xcode'da yapılır.
- Room, arka plan işleri, Coil, Firebase ve harita kütüphaneleri onları kullanan özelliklerle birlikte eklenecek.

### K-012 — Görsel kimlik 🟡
Kurumsal renk/logo kullanım izni olmadığı için doğa paleti kullanılıyor: orman yeşili `#2E6B3F`, toprak
`#9A4F1C`, gökyüzü `#2F6A8F`. Uygulama simgesi jenerik bir dağ+güneş işaretidir. Belediye arması
**kullanılmaz**. Uygulama ve panel "bağımsız hemşehri uygulaması" notunu gösterir (CLAUDE.md §12).

### K-013 — SMS sağlayıcısı ve maliyet 🔴
`SmsProvider` arayüzü ve `FailoverSmsProvider` (birincil → yedek) hazır. Şu an yalnızca `ConsoleSmsProvider` var
ve production'da açılışta reddedilir. Netgsm / İleti Merkezi / Verimor'dan teklif alınacak.
- **Maliyet formülü:** `aylık OTP SMS ≈ aylık giriş × (1 + yeniden gönderim oranı)`. `aylık maliyet = aylık OTP SMS × birim fiyat`.
  Yenileme jetonu 30 gün geçerli olduğundan kullanıcı başına ayda ~1 giriş varsayılır. 25.000 aylık aktif kullanıcı
  ve %20 yeniden gönderim ≈ 30.000 SMS/ay. Birim fiyat `TODO`: tekliflerle doldurulacak.
- `TODO`: SMS başlığı (gönderici adı) kaydı, OTP'nin İYS kapsamı dışında "bilgilendirme" mesajı olduğunun sağlayıcıyla teyidi.

### K-014 — 18 yaş altı 🟡
**Varsayım:** v1'de hesap açma 18+ içindir (aydınlatma metninde beyan). Kütüphane gibi çocukların kullandığı
hizmetler için ebeveyn hesabı üzerinden işlem ya da yüz yüze yol açık kalır. Kesin politika belediye ve
KVKK danışmanıyla Faz 2 öncesi belirlenecek.

### K-015 — Sağlık uçları ✅
`GET /health` (canlılık) ve `GET /health/ready` (DB) yük dengeleyici/izleme için önek dışındadır.
API sürümlemesi `/api/v1` ile yapılır.

### K-016 — Test katmanları ✅
- Birim testleri: servisler, Prisma'dan bağımsız depo arayüzleri üzerinden in-memory sahtelerle çalışır.
- `app.e2e.spec.ts`: gerçek `AppModule` (yönlendirme, doğrulama, hata biçimi, tam OTP akışı), kalıcılık in-memory.
- Migration SQL'i gerçek PostgreSQL motorunda doğrulandı (PGlite: tablolar, deneme sayacı SQL'i, audit tetikleyicisi). CI'da her push'ta `migrate deploy` + sapma kontrolü var.
- **Faz 1:** Testcontainers ile gerçek PostgreSQL entegrasyon testleri (Prisma depoları, yarış senaryoları).

### K-017 — Randevu birimleri (envanter taslağı) 🟡
Belediyeyle teyit edilecek varsayım listesi (CLAUDE.md §13 Faz 0): Zabıta, İmar ve Şehircilik, Fen İşleri,
Mali Hizmetler (tahakkuk/tahsilat), Evlendirme (nikâh), Sosyal Yardım İşleri, Kültür ve Sosyal İşler,
Veteriner İşleri, Temizlik İşleri, Kütüphane. Gerçek liste `kestel.bel.tr/mudurlukler` sayfasından çıkarılıp belediyeyle doğrulanacak.
Hiçbir birim, süre ya da belge listesi teyitsiz production'a girmez.
- **2026-12-07 güncelleme:** Sitedeki 23 müdürlük ve 3 başvuru kılavuzu okundu: docs/BIRIM-ENVANTERI.md. Sitede ayrı bir
  "Veteriner İşleri" ve "Kültür ve Sosyal İşler" var. "Sosyal Yardım" ve "Evlendirme" ayrı müdürlük olarak listelenmiyor
  (asker aile yardımı Yazı İşleri'ne yapılıyor). Pilot sırası önerisi: Kütüphane → Evlendirme → Gelirler → İmar ve Şehircilik.
- Cenaze/defin randevu modülüne alınmaz; telefonla yürür, uygulama yalnızca arama ve kısa rehber gösterir.

### K-018 — Nöbetçi eczane kaynağı 🟡
Birincil kaynak Bursa Eczacı Odası'nın resmî sayfası (docs/VERI-KAYNAKLARI.md §1.1). robots.txt bu sayfayı
yasaklamıyor ancak **yazılı izin yok**. Yol: (1) Oda'dan API/CSV veya izin talebi (belediye adına yazı),
(2) izin gelene kadar scraper yalnızca dev/staging'de çalışır, (3) her zaman panelden manuel giriş yolu açık kalır.
İzin talebi yazısının taslağı hazır: docs/izin/ECZACI-ODASI-IZIN-TALEBI.md (gönderen tercihen belediye; gönderilmedi).
- **Faz 1 uygulaması (2026-12-08, `apps/api/src/pharmacy`):** `PharmacySource` adapter'ı + `BeoPharmacySource`. Ayrıştırıcı her
  kaydı Zod ile doğrular. Bir çalıştırma ya doğrulanmış anlık görüntüyü tek işlemde kaydeder ya da hiçbir şeyi değiştirmez.
  Sayfa beklenenden az kayıt verirse (< 5, düzen değişmiş olabilir) ya da Kestel'e ait olabilecek bir kayıt okunamazsa
  çalıştırma `FAILED` olur, eski veri kalır, alarm üretilir (`AlertNotifier`; şimdilik log, e-posta/Telegram adapter'ı sonra).
  Yalnızca başka ilçelerde okunamayan kayıt varsa Kestel verisi kaydedilir, çalıştırma `PARTIAL` olur.
- Personelin elle girdiği (`MANUAL`) nöbet kaydını scraper asla ezmez. Kaynağın artık listelemediği aynı günlerdeki `SCRAPER` kayıtları silinir.
- `GET /api/v1/pharmacies/duty` (şu an nöbetçi olanlar) ve `?date=YYYY-MM-DD` (o gün başlayan nöbetler). Yanıtta kaynak adı,
  `dataUpdatedAt` (son başarılı okuma ya da elle giriş) ve `stale` (24 saatten eski) var. `Cache-Control: max-age=300` + ETag.
- Ortam değişkenleri: `PHARMACY_SCRAPER_ENABLED` (varsayılan `false`), `PHARMACY_SOURCE_PERMISSION_REF` (production'da scraper
  açıksa zorunlu; izin yazısının sayı/tarihi), `PHARMACY_SOURCE_USER_AGENT` (iletişim adresi içermeli), `PHARMACY_DISTRICT`
  (varsayılan `KESTEL`), `PHARMACY_STALE_AFTER_HOURS` (varsayılan 24). Tek çalıştırma: `npm run pharmacy:ingest -w apps/api`
  (zamanlayıcı/BullMQ işi bunu günde 2–4 kez çağıracak; Redis'li zamanlayıcı ayrı iş).
- Eczanelerde birden çok telefon ve yol tarifi notu olabildiği için `pharmacies.phone` → `phones TEXT[]` + `address_note` (migration 20261208000000).

### K-019 — Nesne depolama 🟡
Dev ortamında MinIO. **Not:** MinIO'nun topluluk sürümü için hazır imaj/ikili dağıtımını 2025'te sınırladığı
bildirildi. Faz 1'de doğrulanıp gerekirse S3 uyumlu bir alternatif (ör. Garage, SeaweedFS) ya da hosting
sağlayıcısının nesne depolaması seçilecek. Kod yalnızca S3 API'sine bağlı kalır.

### K-020 — Personel girişi ✅
Vatandaş: telefon + OTP. Personel (panel): e-posta + güçlü parola + **zorunlu TOTP 2FA** (CLAUDE.md §8.2), Faz 1.
Aynı `users` tablosu, farklı kimlik doğrulama yolu. Panel uçları `/api/v1/admin/*` altında, ayrı rate-limit ile.

### K-021 — iOS: Kotlin Multiplatform + Compose Multiplatform ✅
**Kullanıcı kararı (2026-12-07):** iOS de kapsamda; yaklaşım Kotlin Multiplatform; Mac yok, iOS CI'da derlenir.
- **Yapı:** `apps/android` → `apps/mobile`, üç parça:
  - `composeApp`: ortak KMP kütüphanesi. Arayüz, ViewModel'ler, giriş akışı, ağ katmanı ve testler `commonMain`/`commonTest`'te. iOS için `ComposeApp` framework'ünü üretir.
  - `androidApp`: Android giriş noktası (Application, Activity, manifest, simge), Keystore saklama, derleme türleri ve `BuildConfig`.
  - `iosApp`: yalnızca SwiftUI kabuğu.
  Platforma özgü kod: giriş noktası, güvenli saklama (K-010), HTTP motoru.
  AGP 9'dan beri KMP modülü Android uygulaması olamıyor (`com.android.application` + KMP eklentisi birlikte çalışmıyor). Bu yüzden 2026-12-08'de
  `androidApp` ayrıldı ve `composeApp` `com.android.kotlin.multiplatform.library` eklentisine geçti (PR #32). Bu eklentide tek varyant vardır, `BuildConfig` yoktur.
  Ortama göre değişen değerler (API adresi) `androidApp`'te kalır ve `AppContainer`'a parametre olarak verilir.
- **Neden KMP:** mevcut Kotlin/Compose kodu korunur, iş kuralları (nöbet saati, randevu, SLA) tek yerde yazılıp iki platformda test edilir.
  Flutter/React Native gibi baştan yazım gerekmez. Bedel: iOS'ta da Material 3 görünümü olur (iOS'a özgü görünüm değil).
  Yaşlı kullanıcının iki platformda aynı ekranı görmesi ve tek kullanım rehberi avantaj sayıldı.
- **Değişen kütüphaneler:** Hilt → elle bağımlılık (`AppContainer`), Retrofit → Ktor (Android OkHttp, iOS Darwin motoru),
  DataStore → `KeyValueStore`, `res/values/strings.xml` → `composeResources/values/strings.xml` (iki platform tek Türkçe metin dosyası).
  Ktor'a günlük (logging) eklentisi bilinçli olarak eklenmedi: istek gövdelerinde telefon, OTP ve jeton var.
- **Sürümler (2026-12-08, PR #32):** Kotlin 2.5.0, Compose Multiplatform 1.13.0, JetBrains lifecycle 2.11.0 / navigation-compose 2.10.0,
  material-icons-core 1.7.3, Ktor 3.6.2, kotlinx-serialization 1.13.0, coroutines 1.11.0, multiplatform-settings 1.3.0 (yalnızca iOS Keychain),
  AGP 9.5.3, Gradle 9.9.3. compileSdk 37.1 (Compose 1.13 bunu istiyor), targetSdk 36, minSdk 24.
  Kotlin/Native kütüphaneleri derleyicimizden yeni bir Kotlin ile derlenmişse kullanılamaz, bu yüzden set birlikte yükseltilir
  (Dependabot mobil güncellemeleri tek grup PR'da getirir; Android ve iOS CI yeşilse alınır).
  Compose kütüphaneleri Gradle eklentisinin `compose.*` kısayollarıyla değil, version catalog'daki doğrudan koordinatlarla eklenir
  (kısayollar CMP 1.10'dan beri kullanımdan kalkıyor). Material3'ün sürümü CMP'den ayrıdır (`composeMaterial3`).
- **iOS en düşük sürüm: iOS 15** (yaşlı kullanıcıların eski iPhone'ları). Yalnızca iPhone hedeflenir. iPad'de uyumluluk modunda çalışır.
  ⚠️ Teyit bekliyor: İlk CI derlemesinde bağlayıcı uyarısı çıktı. Compose'un gömülü ICU veri nesnesi (`libicu.icudtl_dat.o`) iOS 17.2 hedefiyle derlenmiş.
  Uygulamanın iOS 15/16'da gerçekten açıldığı bir iOS 15 simülatöründe ya da cihazda denenmeden en düşük sürüm kesin sayılmaz (K-022).
  Sorun çıkarsa en düşük sürüm yükseltilir.
- **Mac yok → iOS yalnızca CI'da:** `.github/workflows/ios.yml` (`macos-15`, Xcode 16 seçilir): ortak testler iOS simülatöründe koşar,
  uygulama imzasız simülatör derlemesiyle bağlanır. `.xcodeproj` repoya girmez; `iosApp/project.yml`'den XcodeGen ile üretilir.
- **Maliyet:** Özel depolarda macOS runner dakikaları Linux'tan kat kat pahalı sayılır (güncel çarpan GitHub faturalama sayfasında).
  Bu yüzden `ios.yml` yalnızca mobil uygulamayı değiştiren PR'larda ve böyle bir birleştirmeden sonra main'de çalışır (2026-12-08'den beri;
  önceden her dalda push'ta çalışıyordu ve main'i alan API/npm dallarında da boşuna tetikleniyordu). Yalnızca `androidApp` değişirse çalışmaz.
  Kota yine sorun olursa: self-hosted Mac.
- **Geliştirme ortamı:** `debug`'da iOS simülatörü API'ye `http://localhost:3000/` ile erişir. ATS yalnızca yerel ağ için düz HTTP'ye izin verir (`NSAllowsLocalNetworking`).
- **Sınır:** Ekranların iOS'ta gerçekten nasıl göründüğü, VoiceOver ve Dynamic Type henüz hiç denenmedi. Mac/cihaz erişimi (K-022) gerekir.

### K-022 — App Store yayın hesabı ve iOS'u cihazda deneme 🔴
- App Store'a yayın ve TestFlight için **Apple Developer Program** üyeliği gerekir (yıllık ücret). Kimin adına açılacağı (kişisel / şirket / belediye)
  Play Store hesabı kararıyla birlikte verilmeli. Kurum adına üyelik D-U-N-S numarası ister.
- iOS'u cihazda denemek, ekran görüntüsü almak ve mağazaya göndermek için Mac (veya bulut Mac) gerekir. CI imzasız simülatör derlemesi yapar.
  TestFlight'a CI'dan yükleme, imzalama sertifikaları GitHub Secrets'a konduktan sonra eklenebilir (sertifikalar repoya girmez, CLAUDE.md §0.3).

### K-023 — Kütüphane: mevcut sistemler ve entegrasyon yolu 🟡
Faz 0 keşfi (docs/VERI-KAYNAKLARI.md §6.1): Kestel Millet Kütüphanesi'nde **iki ayrı sistem** çalışıyor.
1. **Koha 22.11** (açık kaynak; katalog, ödünç/iade, kitap ayırtma). Koha'nın belgelenmiş REST API'si var.
   → CLAUDE.md §6.3.1 seçenek **(a)**: kitap arama/ayırtma/ödünç durumu için `LibraryIntegration` adapter'ı Koha API'sine bağlanır,
   tek doğruluk kaynağı Koha kalır. Belediyeden API'yi açması ve salt-okur + ayırtma yetkili bir OAuth2 istemcisi istenir.
2. **Masa rezervasyon uygulaması** (`kutuphane.kestel.bel.tr/rezervasyon`; üyelik, bugün/yarın rezervasyonu, karekodla giriş, anlık doluluk).
   Sağlayıcısı ve API'si bilinmiyor. → Belediyeden sağlayıcı, sözleşme ve dışa aktarma/API bilgisi istenir. API varsa (a), yoksa (b):
   işlevler KESTELİM'e taşınır, geçiş döneminde kapasite bölüştürülür, üye verisi panelden içe aktarılır.
- **İzinsiz kazıma ya da otomatik giriş yapılmaz.** Mevcut sistemlerin hesaplarına bağlanmak için belediyenin yazılı onayı gerekir.
- **Kural motoru varsayılanları** mevcut kurallardan alınır (yayımlanmış kural sayfası): karekod penceresi −5/+15 dk, açık saatler 09:00–00:00,
  12 yaş alt sınırı, 12–14 yaş için yalnızca alt okuma salonu, masadan 15 dk uzaklaşmada masanın boşaltılması, ceza puanı sistemi.
  Ceza puanı tablosu ve kişi başı günlük süre/hak sitede yok: `TODO(VERİ)`. `library_rules` bu değerleri ayar olarak tutar, kodda sabit olmaz.
- **K-014 ile ilişki:** Kütüphane 12+ yaşa hizmet veriyor, KESTELİM hesabı ise v1'de 18+. 12–17 yaş için ebeveyn hesabı üzerinden
  rezervasyon mu, yoksa mevcut sistemin kullanılmaya devam etmesi mi? Belediye + KVKK danışmanıyla Faz 2 öncesi karar verilecek.

### K-024 — Acil durumda yalnızca 112 gösterilir ✅
Bursa'da polis (155), jandarma (156), itfaiye (110), AFAD (122), orman yangını (177) ve sahil güvenlik (158) 112'de birleşti
(AFAD Bursa, 08.10.2026; docs/VERI-KAYNAKLARI.md §5). Uygulama acil durum ekranında ve şikayet formundaki kırmızı uyarıda yalnızca
**112**'yi gösterir; eski numaraları ayrı ayrı listelemez (yaşlı kullanıcıda kafa karışıklığı ve yanlış numara riski).
Konuşamayan kullanıcılar için "SMS 112" ve "Web İhbar", işitme engelliler için "Engelsiz 112" bilgisi eklenir.
CLAUDE.md §6.4'teki "112/110/155" metni bu karara göre "112" olarak uygulanır.

### K-025 — Tasarım sistemi 🟡
Ayrıntı: docs/TASARIM-SISTEMI.md.
- **Font:** sistem fontu (Roboto / San Francisco). Gömülü font yok: indirme boyutu küçük kalır, Türkçe karakter ve Dynamic Type sorunsuz.
- **Renk:** K-012 doğa paleti. Material 3'ün tüm yüzey rolleri elle tanımlı (varsayılan mor tonlar sızmıyor). Bilgi/başarı/uyarı/hata/nötr
  durum tonları eklendi. Her metin/zemin çifti WCAG AA (4,5:1); `ThemeContrastTest` iki platformda koşar ve yeni çiftler eklendikçe büyür.
- **Bileşenler:** 56dp ana düğme, ikon+metinli durum rozeti, uyarı bandı, 112 kutusu, çıkmaz sokaksız hata ekranı.
- **Prototip:** Figma yerine tıklanabilir HTML prototip (8 ekran, `[ÖRNEK]` veri). Belediye sunumu için yeterli; kurumsal kimlik izni
  gelirse renkler yeniden üretilip kontrast testi tekrar koşulur. Varsayım: kullanıcı/belediye geri bildirimiyle değişebilir.

### K-026 — Yetkilendirme (RBAC + birim kapsamı) ✅
- **Rota bazlı, açıkça işaretli:** vatandaş uçları `@CitizenAuth()`, panel uçları `@StaffAuth(roller, { unitParam })`. Global "her şey kapalı" guard'ı yerine bu seçildi; çünkü aynı anda birden çok ajan herkese açık bilgi uçları (eczane, pazar, duyuru) yazıyor ve global guard onları sessizce kırardı. Kural: `/admin/*` altındaki **her** uç `@StaffAuth` taşır (kod incelemesinde kontrol edilir).
- **İki ayrı oturum türü:** erişim jetonunda `typ` = `citizen` (SMS OTP) ya da `staff` (parola + TOTP). Vatandaş jetonu panelde, personel jetonu mobil uçlarda geçmez (401).
- **Rol ve durum her istekte veritabanından** okunur (PK sorgusu); jetondaki rol iddiasına güvenilmez. Rolü düşürülen, askıya alınan ya da silinen hesap 15 dakikalık jeton süresini beklemeden erişimi kaybeder.
- **Birim kapsamı:** `users.role` *ne* yapabileceğini, `staff_members` *nerede* yapabileceğini söyler. STAFF / UNIT_MANAGER / LIBRARY_STAFF yalnızca üye oldukları birimler; ADMIN / SUPER_ADMIN tüm birimler; CONTENT_EDITOR birim verisine (randevu, şikayet) erişemez.
- **IDOR:** başkasına ait (ya da başka birimin) kayıt **404** döner, 403 değil — kimlikler yoklanamasın. Servislerde `assertOwner` / `assertUnitAccess`, listelerde `unitFilter`.
- **Denetim kaydı:** panel yazma uçları `@Audit({ action, entity })` taşır; gövde gizli alanlardan arındırılıp (parola, kod, jeton → `[REDACTED]`) telefonlar maskelenerek `audit_logs`'a yazılır. Tablo veritabanı tetikleyicisiyle salt-eklemelidir.
- **Log maskeleme:** uygulama logger'ı (`RedactingLogger`) tüm mesajlardaki telefon numaralarını son iki hane hariç maskeler (§10.2).

### K-027 — Gerçek PostgreSQL entegrasyon testleri ✅
K-016'daki Testcontainers planı yerine: `TEST_DATABASE_URL` verilen sunucuda her test dosyası kendi geçici veritabanını açar, `prisma migrate deploy` ile tüm migration'ları uygular, sonunda siler (`*.int.spec.ts`). Gerekçe: CI zaten PostgreSQL servisi çalıştırıyor; Docker-in-Docker gerektirmez, migration'ları da her seferinde sınar. CI'da `REQUIRE_DB_TESTS=1` → değişken yoksa testler atlanmaz, **hata verir**. Yerelde `TEST_DATABASE_URL` yoksa bu dosyalar atlanır (README'de komut).

### K-028 — Hesap silme ve saklama işi 🟡
- `DELETE /me` tek işlemde: hesap `DELETED`, **tüm yenileme jetonları iptal**, cihazlar (push jetonları) silinir; erişim jetonu da guard'ın DB kontrolü sayesinde anında geçersizleşir.
- **Telefon numarası hemen serbest kalır** (`phone_e164` → `deleted_phone_e164`); aynı numarayla giriş yeni, boş bir hesap açar. 30 günlük süre yalnızca kötüye kullanım/şikayet incelemesi içindir; geri yükleme akışı yoktur.
- **30 gün sonra** (`ACCOUNT_ANONYMIZE_AFTER_DAYS`) ad, numara, mahalle, KVKK onayı, bildirim tercihleri kalıcı olarak silinir; satır (kimliği) kalır ki şikayet/randevu kayıtları ve `audit_logs` bütünlüğü bozulmasın. Şikayet içeriklerinin saklama süresi belediye mevzuatına göre netleşecek (§10.1, Açık Sorular).
- OTP kayıtları 24 saat sonra silinir.
- **Zamanlayıcı:** BullMQ henüz kurulu değil; saklama işi API içinde saatlik çalışır ve PostgreSQL `pg_try_advisory_xact_lock` ile birden çok kopyada yalnızca bir kez koşar (`JOBS_ENABLED`). İş idempotent; BullMQ geldiğinde yalnızca tetikleyici taşınır.
- Hesap silmede ileri tarihli randevular (`CANCELLED_BY_USER`, `ACCOUNT_DELETED`) ve kütüphane rezervasyonları aynı işlemde iptal edilir, koltuklar boşalır; anonimleştirmede randevu notları silinir. `/me/export` randevuları ve kütüphane rezervasyonlarını içerir. Şikayetler için bkz. K-049.

### K-029 — Bildirim tercihleri 🟡
KVKK §10.1 (bildirim isteğe bağlı rıza): duyuru, kesinti, etkinlik, pazar günü ve sabah eczane bildirimleri **varsayılan kapalı**; kullanıcının başlattığı hizmetin bildirimleri (randevu hatırlatma, şikayet durumu) **varsayılan açık**; acil durum/afet uyarıları kapatılamaz. İşletim sistemi bildirim izni ayrıca istenir. Belediye ile teyit edilecek.

### K-030 — Panel girişi ayrıntıları ✅
- **Akış:** `POST /admin/auth/login` (e-posta + parola) → 5 dk'lık *challenge* jetonu → ilk girişte TOTP kurulumu (`totp/setup` → `totp/activate`, 10 kurtarma kodu **bir kez** gösterilir), sonraki girişlerde `totp/verify` (6 haneli kod ya da tek kullanımlık kurtarma kodu). Personel oturumu yalnızca bu yoldan açılır; TOTP atlanamaz.
- **Parola:** argon2id (OWASP taban: 19 MiB, t=2, p=1). Politika (NIST 800-63B): en az 12, en çok 128 karakter; 16'dan kısaysa en az 3 karakter sınıfı; yaygın parolalar (Türkçe dahil kısa liste) ve e-posta/ad içeren parolalar reddedilir; zorunlu periyodik değişim yok. Parola değişince tüm panel oturumları ve açık challenge'lar düşer.
- **TOTP:** RFC 6238 (SHA-1, 6 hane, 30 sn, ±1 adım sapma), bağımlılıksız uygulama + RFC test vektörleri. Sır AES-256-GCM ile şifreli (`TOTP_ENCRYPTION_KEY`, secret manager'da); her kod adımı **bir kez** kabul edilir (atomik `totp_last_step`). Kurtarma kodları HMAC ile hash'li.
- **Kaba kuvvet:** hesap başına 5 hatalı deneme (parola ya da kod) → 15 dk kilit (tek SQL ifadesiyle atomik sayaç); IP başına 15 dk'da 30 giriş isteği (şimdilik süreç içi sayaç, Redis gelince ortak sınırlayıcıya taşınır — K-006). Bilinmeyen e-posta ile yanlış parola aynı yanıtı ve aynı süreyi alır.
- **Oturum:** personel erişim jetonu 10 dk, yenileme jetonu 12 saat (`STAFF_*_TTL`); yenileme jetonu tablosunda `audience` sütunu var, vatandaş ve personel jetonları birbirinin uçlarında dönmez. Panel (Next.js) yenileme jetonunu yalnızca sunucu tarafında, httpOnly çerezde tutmalı.
- **İlk yönetici:** `npm run staff:create -w apps/api` (parola ortam değişkeninden). Diğer hesaplar panelden (`/admin/staff`): yönetici geçici parola alır (bir kez gösterilir, `must_change_password` → panel değiştirmeye zorlar), kişi ilk girişte kendi TOTP'sini kurar. Rol tavanı: ADMIN yalnızca STAFF/UNIT_MANAGER/CONTENT_EDITOR/LIBRARY_STAFF atar ve yöneticilere dokunamaz; ADMIN/SUPER_ADMIN yalnızca SUPER_ADMIN'den. Kimse kendi rolünü/durumunu değiştiremez. Rol/durum değişikliği, parola ve 2FA sıfırlama tüm panel oturumlarını kapatır. Bilinen risk: TOTP kurulmadan önce geçici parolayı bilen yönetici hesabı ele geçirebilir — denetim kaydında görünür; kişi hesabı hemen açmalı.

### K-031 — Randevu çekirdeği 🟡
- **Çift rezervasyon yok:** koltuk yalnızca `UPDATE appointment_slots SET booked_count = booked_count + 1 WHERE … AND booked_count < capacity` ile alınır (okuma-değiştirme-yazma yok) + `CHECK (booked_count <= capacity)`. Gerçek PostgreSQL'de 10 kişilik slota **1000 eşzamanlı** deneme → tam 10 randevu (test).
- **Kullanıcı kuralları ve çift dokunuş:** her rezervasyon işlemi kullanıcı kimliğine bağlı `pg_advisory_xact_lock` alır; aynı kullanıcının paralel istekleri sıraya girer. `Idempotency-Key` başlığı **zorunlu** (`UNIQUE(user_id, idempotency_key)`); aynı anahtar → aynı randevu (200 + `Idempotent-Replayed`), aynı anahtar farklı slot → 422.
- **Yeniden planlama** tek işlemde: önce yeni koltuk alınır, sonra eskisi iptal edilip boşaltılır; yeni slot doluysa eski randevu aynen kalır.
- **Varsayılan kurallar** (hizmet başına `services.booking_rules` ile değiştirilebilir; belediyeyle teyit edilecek): hizmet başına 1 aktif randevu, toplam 3 aktif, aynı gün en çok 2, iptal/değişiklik başlangıçtan en geç 120 dk önce, 30 gün ileriye kadar, en az 15 dk sonrası; 90 günde 2 "gelmedi" → son gelmeyişten itibaren 30 gün yeni randevu yok (telefonla belediye yolu açık, §9).
- **Saat dilimi:** Türkiye 2016'dan beri sabit UTC+3; yerel tarih hesapları bu ofsetle yapılır (`local-time.ts`), değişirse tek dosya değişir.
- **Slot üretimi:** haftalık şablon (`slot_templates`) → hizmetin rezervasyon ufkuna kadar saatlik iş (advisory lock); mevcut slotlara dokunmaz, `slot_exceptions` içine slot üretmez. Halihazırda açılmış slotların istisnayla kapatılması ve etkilenen randevuların iptali + bildirimi panel diliminde.
- **Hatırlatmalar:** 5 dakikada bir; randevuya 2–24 saat kala "yarın" hatırlatması, 0–2 saat kala "yaklaşıyor" hatırlatması. Her hatırlatma gönderilmeden önce tek `UPDATE … RETURNING` ile sahiplenilir (birden çok kopya ya da tekrar → tek gönderim). Hatırlatmayı kapatan kullanıcıya gitmez (K-029); mobil uygulama yerel bildirimle de hatırlatır.
- **QR içeriği:** `KESTELIM:APPT:1:<randevuId>:<kod>` — kişisel veri içermez; kod okunması kolay 6 karakter (0/O, 1/I gibi karışanlar yok).

### K-032 — Bildirim gönderimi ve telefonla randevu 🟡
- **Push:** `PushSender` arayüzü; varsayılan `LogPushSender` yalnızca loglar. FCM adapter'ı Firebase projesi ve servis hesabı (secret manager'da) hazır olunca eklenir — `TODO(VERİ)`: Firebase projesi kimin hesabında açılacak (geliştirici mi, belediye mi). Geçersiz jetonlar sağlayıcı bildirince silinir.
- `UserNotifier`: kullanıcının tercihlerine uyar (K-029); kullanıcının kendi işiyle ilgili zorunlu bildirimler (birim randevusunu iptal etti, kapanış) tercihten bağımsız gider. Push hatası iş işlemini geri almaz.
- **Telefonla / gişede randevu (§9):** personel numarayı girer; numara kayıtlıysa o hesap, değilse ad + numaradan oluşan **minimal hesap** açılır (OTP yok, KVKK onayı yok). Kişi uygulamaya hiç girmeyebilir; birim aydınlatmayı sözlü/basılı yapar (belediye ile netleşecek). Kişi sonra aynı numarayla girerse randevularını görür ve KVKK onayı istenir. Aynı kurallar ve atomiklik geçerli; `channel = PHONE`, `created_by_id` personel.
- **Kapanış (slot_exceptions):** kayıt + çakışan slotların kapatılması + randevuların `CANCELLED_BY_UNIT` yapılması tek işlemde; ardından her etkilenen vatandaşa push. Yeniden planlama önerisi: bildirim uygulamada randevu ekranına götürür (ayrı "öneri" uç noktası şimdilik yok).

### K-033 — Kütüphane rezervasyonu (§6.3.1) 🟡
- **Model:** masa/oda/etkinlik `library_resources`; rezervasyon `library_reservations` (kaynak + `[starts_at, ends_at)`). §4'teki "`appointment_slots.resource_id`" önerisi yerine ayrı tablo seçildi: masa rezervasyonu önceden üretilmiş slot değil, serbest seçilen (yarım saatlik dilimlere hizalı) zaman aralığıdır; ayrıca check-in/serbest bırakma yaşam döngüsü randevudan farklıdır. `appointment_checkins` yerine check-in alanları rezervasyonun üzerinde.
- **Çakışma yok, veritabanı garantisi:** `EXCLUDE USING gist (resource_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE status IN (BOOKED, CHECKED_IN)` (btree_gist). Ekleme `ON CONFLICT DO NOTHING` ile yapılır; "bana en uygun masa" yarışı kaybedince sıradaki boş masayı dener. Test: aynı masaya 200 eşzamanlı deneme → 1; 9 boş masaya 30 kişi → 9 farklı masa.
- **Kurallar** (`library_rules`, panelden): açılış 09:00–24:00 ve QR penceresi −5/+15 dk yayımlanmış kurallardan (K-023); yarım saatlik dilim, tek seferde en çok 180 dk, günde en çok 360 dk, bugün + yarın, 30 günde 3 "gelmedi" → 7 gün kısıt **varsayım** (`TODO(VERİ)`: kütüphaneden teyit). Sınav dönemi (`exam_periods`) günlük/blok sınırlarını daraltabilir.
- **Otomatik serbest bırakma:** her dakika; başlangıçtan 15 dk sonra hâlâ check-in yoksa `RELEASED_NO_SHOW` (masa boşalır, ceza sayacına girer). Erken çıkış: vatandaş "bırak" der, kalan süre serbest kalır.
- **Check-in:** kapıdaki tablet / görevli paneli QR'ı okur (`LIBRARY_STAFF`, birim kapsamı). Masadan 15 dk uzaklaşma kuralı fiziksel denetimdir, uygulamada yok.
- **Henüz yok** (etkinlik kontenjanı K-037'de): mevcut rezervasyon sisteminden üye/rezervasyon içe aktarma (sağlayıcı/API bilinmiyor, K-023), Koha kitap ayırtma adapter'ı (API erişimi bekleniyor), 12–17 yaş politikası (K-014: hesaplar 18+).

### K-037 — Kütüphane etkinlik kontenjanı (§6.3.1) 🟡
- **Model:** masa/oda rezervasyonundan ayrı (`library_events`, `library_event_registrations`): etkinlik bir zaman aralığı değil, kontenjanlı tek oturumdur. Başlık, yer, "kimin için" notu (ör. "7–12 yaş"), kontenjan, bekleme listesi boyu (varsayılan **10**, 0 = liste yok), kayıt başına en çok yer (varsayılan **1**; ör. 2 = veli + çocuk — çocuğa ait hiçbir veri alınmaz, K-014), isteğe bağlı kayıt açılış zamanı. Sayılar **varsayım**, `TODO(VERİ)`: kütüphaneden teyit.
- **Kontenjan garantisi:** her kayıt/iptal/kontenjan değişikliği etkinlik satırını `SELECT … FOR UPDATE` ile kilitleyip dolu yeri `SUM(seats)` ile sayar; sayaç sütunu yok (kayma olamaz). Kişi başına tek aktif kayıt kısmi tekil indeksle (`status IN (REGISTERED, WAITLISTED)`); Idempotency-Key zorunlu. Test: 10 kişilik etkinliğe 60 eşzamanlı istek → 10 kayıt, 5 bekleme, 45 ret.
- **Bekleme listesi:** yer açılınca (iptal, kontenjan artışı, hesap silme) sıradaki kişilerden **sığan ilk kişi** terfi eder (3 kişilik aile 1 boş yere sığmıyorsa arkasındaki tek kişi alınır; aile sırasını korur) ve push alır (kendi kaydı → tercihten bağımsız, K-029). Hesap silmede boşalan yerler dakikalık iş turunda dağıtılır. Etkinlik başlayınca bekleyenler `EXPIRED`; başlangıçtan sonra terfi yok.
- **İptal:** vatandaş etkinlik başlayana kadar iptal edebilir. Kütüphane etkinliği gerekçeyle iptal ederse tüm kayıtlı/bekleyenler `EVENT_CANCELLED` olur ve push alır.
- **Giriş:** bilet QR'ı ayrı önek (`KESTELIM:LEV:1:…`) — masa QR'ı etkinliğe giriş yaptıramaz; başlangıçtan 30 dk önce açılır, bitişte kapanır. Bitişte giriş yapmamış kayıtlar `NO_SHOW`; **masa rezervasyonu cezasına sayılmaz** (ücretsiz etkinliklerde caydırıcılık şimdilik gereksiz; kütüphane isterse eklenir).
- **Personel:** `LIBRARY_STAFF` + yöneticiler, birim kapsamlı (başka kütüphanenin etkinliği 404). Katılımcı listesinde yalnızca ad soyad ve kod; telefon yok (iletişim push ile).
- **KVKK:** hesap silmede gelecekteki kayıtlar iptal; "Verilerimi indir"e etkinlik kayıtları eklendi; anonimleştirmede tekrar koruma anahtarı silinir.
- **Henüz yok:** etkinlik hatırlatma push'u, yaş/üye tipi kısıtı (kullanıcı tipi alanı yok), panel arayüzü, mobil ekran.

### K-036 — Bildirim merkezi (§8.1) 🟡
- **Kampanya:** başlık (≤65) + metin (≤240, kilit ekranında kesilmesin), kategori, hedef kitle, isteğe bağlı derin bağlantı (`announcement`, `event`, `market`, `pharmacy`, `appointments`, `emergency` + kayıt id'si). Hemen ya da en çok 30 gün ileriye zamanlanır; gönderilmeden ya da gönderim sürerken iptal edilebilir (sürüyorsa bir sonraki sayfadan önce durur). Push verisinde kişisel veri yok (`type=campaign, campaignId, category, link`).
- **Hedef kitle:** `ALL` (tüm aktif vatandaşlar), `NEIGHBORHOODS` (profil mahallesi), `USERS` (en çok 1000 kişi), `UNIT_APPOINTMENTS` (bir birimde belirli aralıkta — en çok 31 gün — `BOOKED` randevusu olanlar; "birim yarın kapalı" gibi duyurular için). Personel hesapları kampanya almaz; silinmiş/askıdaki hesaplar hariç.
- **Tercihlere uyum (K-029):** kategori → tercih: Duyuru→`announcements`, Kesinti→`outages`, Etkinlik→`events`, Pazar→`marketDay`, Eczane→`pharmacyMorning`, Randevu→`appointmentReminders`; **Acil** kapatılamaz. Önizleme ve rapor, tercihi kapalı ve cihazı olmayan kişileri ayrıca sayar (belediyeye "neden herkese gitmedi" sorusunun yanıtı).
- **Yetki:** Acil ve kişi seçerek gönderim yalnız `ADMIN`/`SUPER_ADMIN` (tercihleri ezdiği / kişiyi hedeflediği için); ilçe ve mahalle gönderimi `CONTENT_EDITOR` + yöneticiler; randevu sahiplerine gönderim o birimin `UNIT_MANAGER`'ı + yöneticiler. Randevu kategorisi ilçe geneline gönderilemez. Birim müdürü yalnız kendi biriminin kampanyalarını görür (başkasınınki 404). Oluşturma ve iptal denetim kaydına yazılır; yanıt seçilen kişilerin id'lerini değil sayısını döner.
- **Toplu gönderim:** kullanıcılar id sırasıyla 500'erlik sayfalarla gezilir, her FCM çağrısı en çok 500 jeton (multicast sınırı). Her sayfadan sonra sayaçlar + imleç + nabız (`heartbeat_at`) tek güncellemeyle yazılır; geçersiz jetonlar cihazdan silinir. Kampanya `FOR UPDATE SKIP LOCKED` ile sahiplenilir: birden çok API kopyası aynı işi çalıştırabilir, aynı kampanyayı ikisi birden göndermez. Yarıda kalan gönderim, nabzı 5 dk eskiyince kaldığı sayfadan devam eder; 3 başarısız denemeden sonra `FAILED`. Bilinen sınır: FCM çağrısı ile imleç yazımı arasında çökme olursa en çok bir sayfa iki kez gidebilir (kabul edildi; tam tekillik için cihaz başına teslim kaydı gerekir, 30 bin cihazda değmez).
- **Zamanlayıcı:** dakikada bir (süreç içi, `JOBS_ENABLED`); hemen gönderimde oluşturma anında da tetiklenir. `feat/jobs-bullmq` (K-054) main'e girince iş kayıt defterine taşınır.
- **Henüz yok:** FCM adapter'ı (Firebase projesi bekleniyor, K-032 — şimdilik log), FCM topic ile ilçe geneli gönderim (şimdilik jeton listesi; 30 bin cihazda ~60 çağrı yeterli), duyuru kaydıyla otomatik bağlama (`announcements.push_sent`, içerik ajanının alanı), panel arayüzü, kullanıcı grubu olarak "kütüphane üyeleri" gibi etiketler (kullanıcı tipi alanı yok).

### K-039 — e-Devlet ile girişe hazırlık (§5.2) 🟡
- Giriş yöntemleri `AuthProvider` arayüzüyle soyutlandı: yöntem yalnızca kişiyi doğrular ve `VerifiedIdentity` döner; hesap, oturum, jeton, KVKK onayı yönteme bağlı değildir. Bugünkü SMS OTP girişi `SmsOtpAuthProvider` üzerinden geçer (davranış ve uçlar değişmedi).
- e-Devlet **uygulanmadı** (kurum başvurusu ve protokol gerekir). Plan `docs/EDEVLET.md`'de: sistem tarayıcısında PKCE'li yönlendirme (WebView yok), TC kimlik no yalnız bellekte, saklanan tek değer anahtarlı özet (HMAC, düz SHA-256 değil), mevcut SMS hesabına profilden bağlama, e-Devlet her zaman isteğe bağlı.
- `TODO(VERİ)`: belediyenin başvurusu ve resmî entegrasyon belgesi.

### K-038 — Randevu ve kütüphane kullanım raporları (§8.1) 🟡
- **Dönem:** `period=week` (İstanbul saatiyle Pazartesi–Pazar) ya da `month` (takvim ayı), `date` dönemi seçer; ya da açık `from`–`to` (en çok 366 gün). Randevu, **slotunun günü**ne sayılır (alındığı güne değil); Pazar 23:30 o haftadadır.
- **Göstergeler:** durum dağılımı (bekleyen, gerçekleşen, gelmedi, vatandaş/birim iptali), kanal (uygulama / telefonla / yüz yüze — telefonla yolun kullanımı da görünür, §9), açılan kontenjan (yalnız `OPEN` slotlar), **doluluk** = (bekleyen + gerçekleşen + gelmedi) / açılan kontenjan, **gelmeme oranı** = gelmedi / (gerçekleşen + gelmedi), gün gün döküm, saat bazında yoğunluk (iptaller hariç), birim ve hizmet tabloları; kütüphane için rezervasyon, giriş yapılan, serbest bırakılan (gelmedi), gelmeme oranı, kullanılan saat (§6.3.1 "belediyeye sunulabilir veri").
- **Kişisel veri yok:** yalnızca toplamlar; ad, telefon, not çıkmaz (testli). Dışa aktarmalar denetim kaydına yazılır.
- **Kapsam:** `UNIT_MANAGER` ve `LIBRARY_STAFF` kendi birimleri, `ADMIN`/`SUPER_ADMIN` tümü; kapsam dışı `unitId` 404. `STAFF` ve `CONTENT_EDITOR` rapor görmez.
- **Biçimler:** JSON özet (panel grafikleri), CSV (hizmet tablosu; şikayet raporuyla aynı Excel-Türkçe biçimi: BOM, `;`), XLSX (Özet, Birimler, Hizmetler, Günler, Saatler, Kütüphane sayfaları). XLSX **bağımlılıksız** küçük bir yazıcıyla üretilir (Node `zlib`; metinler satır içi dize — formül olarak çalışamaz; openpyxl ile açıldığı doğrulandı). Gerekçe: tek ihtiyaç tablo yazmak; büyük bir kütüphane tedarik zinciri ve lisans yükü getirir.
- **Henüz yok:** PDF ve otomatik haftalık e-posta (kuyruk altyapısı K-054 ve e-posta sağlayıcısı gerekli), etkinlik katılım raporu, panel ekranı.

### K-050 — Eczane verisinde elle düzeltme ✅
Panel uçları `/api/v1/admin/pharmacies` ve `/api/v1/admin/pharmacy-shifts`; `@StaffAuth(['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'])`
(eczane verisi içeriktir, birime bağlı değildir; K-026). Kural: **kaynaktan gelen veri kaynağındır**; personel kaynağı ezmez,
gerektiğinde nöbeti devralır. (Bu dosyadaki K-040…K-049 aralığı başka bir çalışma oturumuna ayrıldı.)
- Kaynakta olmayan eczane elle eklenebilir ve düzenlenebilir. Kaynaktan gelen eczanenin adı/adresi/telefonu panelden
  değiştirilemez (bir sonraki okumada geri yazılırdı; hata Eczacı Odası'na bildirilir). Ama **gizlenebilir** (`active=false`);
  kaynak okuması bu alana dokunmaz.
- Elle nöbet: kaynak çöktüğünde ya da yanlış olduğunda girilir. Aynı eczane + aynı başlangıçta kaynaktan gelmiş bir nöbet varsa
  elle giriş onu **devralır** (kaynak MANUAL olur, kaynağın söylediği saat denetim kaydında kalır) ve kaynak okuması artık ona
  dokunmaz. Aynı yerde zaten elle girilmiş nöbet varsa üzerine yazılmaz (`SHIFT_CONFLICT`); düzenlenir.
- Yalnızca elle girilmiş nöbetler düzenlenir/silinir. Saatler açık saat dilimiyle gelir (`2026-12-08T18:30:00+03:00`);
  nöbet en çok 48 saat, başlangıç bugünden en çok 31 gün önce / 366 gün sonra (yanlış yıl gibi yazım hatalarını yakalar).
  Koordinatlar Türkiye sınırları dışındaysa reddedilir (enlem/boylam yer değiştirmesini yakalar).
- **Denetim kaydı:** diğer panel uçları `@Audit` ile işlem bittikten sonra kayıt yazar. Burada değişiklik ve `audit_logs`
  satırı **aynı veritabanı işleminde** yazılır: kayıtsız düzeltme olmaz ve kayıtta önceki/sonraki değer ile devralınan kaynak
  nöbeti bulunur (istek gövdesi bunu söylemez). Telefon numaraları `AuditService` ile aynı kuralla maskelenir.
- Elle değişiklik herkese açık listedeki "veri tarihi"ni günceller; uygulama en geç 5 dk (önbellek) sonra görür.
### K-040 — Uygulama yapılandırması (`app_config`) ✅
- Numara aralığı: bu ajanın kararları K-040'tan başlar (paralel PR'larda K-026…K-039 çakışmasın diye).
- `app_config` anahtarları (JSON değer): `min_version_android`, `min_version_ios`, `latest_version_android`, `latest_version_ios`
  (`"MAJOR.MINOR.PATCH"`), `maintenance` (`{ "enabled": true, "message": "…" }`). Özellik bayrakları `feature_flags` tablosundan
  `{ anahtar: açık/kapalı }` olarak döner; `payload` istemciye gitmez.
- **Bozuk değer istemciyi kilitlemez:** biçimi yanlış bir anahtar yok sayılır ve log'a uyarı düşer. Gerekçe: tek bir yazım hatası
  bütün kullanıcılara "güncelleme zorunlu" ya da boş ekran göstermemeli (§9 "çıkmaz sokak yok").
- **Zorunlu güncelleme yalnızca güvenlik içindir** (§11): `min_version_*` yalnızca güvenlik açığında yükseltilir; normal yeni sürüm
  `latest_version_*` ile kapatılabilir bir "yeni sürüm var" ipucu gösterir.
- Bakım modunda mesaj boşsa i18n'deki varsayılan Türkçe metin (112 hatırlatmalı) döner.
- Önbellek 60 sn: bakım modu açıldığında en geç ~1 dakikada tüm istemcilere ulaşır; tepe yükte bu uç tek satırlık iki sorgudur.

### K-041 — Şikayet/talep çekirdeği (Faz 3) 🟡
- **Numara aralığı:** bu ajanın kararları K-040'tan başlar (paralel PR'larla çakışmasın diye).
- **Takip no:** `KST-YYYY-NNNNNN`; yıl Europe/Istanbul'a göre (31 Aralık 23:30 → o yıl, 00:30 → yeni yıl). Her yıl için tek satırlık
  `complaint_sequences` sayacı `INSERT … ON CONFLICT DO UPDATE … RETURNING` ile atomik artar; eşzamanlı 50 gönderim gerçek
  PostgreSQL'de boşluksuz, tekrarsız numara aldı. Yılda 999.999 sınırı ilçe ölçeğinde (~70 bin nüfus) yeterli.
  Aynı Idempotency-Key ile yarışan bir tekrar, kaybettiği durumda bir numarayı "yakabilir"; numaralarda nadir boşluk kabul edilir.
- **Idempotency-Key zorunlu** (`POST /complaints`): 8-128 URL-güvenli karakter; (kullanıcı, anahtar) benzersiz. Tekrar → aynı şikayet, 200.
- **Kullanıcı kısıtı:** 24 saatte en çok 10 bildirim (`COMPLAINT_RATE_LIMITED`); fazlası için belediye telefonu önerilir.
- **SLA:** kategori `sla_hours` (varsayılan 72) **takvim saati** olarak; mesai saati takvimi belediyeyle netleşince değişebilir.
  Vatandaşa açık bildirimlerde `expectedBy` olarak gösterilir (şeffaflık).
- **Vatandaş eylemleri:** ek bilgi (kapanana/reddedilene kadar); puan 1-5 yalnızca `RESOLVED` iken ve bildirimi `CLOSED` yapar;
  yeniden açma yalnızca `RESOLVED` iken, çözümden sonraki **14 gün** içinde ve en çok **3 kez** (sonrası telefonla). Yeniden açılan
  bildirim yeni SLA alır, yükseltme seviyesi sıfırlanır.
- **Durum akışı (personel):** `RECEIVED→TRIAGED→ASSIGNED→IN_PROGRESS→RESOLVED→CLOSED`, her açık durumdan `REJECTED`;
  `RESOLVED→IN_PROGRESS` (yanlışlıkla çözüldü işaretlendiyse). `REOPENED` yalnızca vatandaştan gelir. `CLOSED` ve `REJECTED` son durumdur.
- **Eşzamanlılık:** durum değişiklikleri "beklenen durumdaysa uygula" (compare-and-set) ile yapılır; personel ve vatandaş aynı anda
  işlem yaparsa biri `COMPLAINT_STATE_INVALID` (409) alır, kimsenin değişikliği sessizce ezilmez.
- **Gizlilik:** vatandaş yanıtında atanan personel, iç not, moderasyon gerekçesi, idempotency anahtarı yok; zaman çizelgesi
  beyaz listeli alanlarla (yazan: VATANDAŞ/BELEDİYE/SİSTEM — personel adı asla). Başkasının bildirimi 404 (IDOR, §10.2).
- **Hesap silinince** şikayet kaydı kalır, `user_id` boşalır (`ON DELETE SET NULL`, §10.1); "Ben de yaşıyorum" kayıtları silinir.
- **Başka kuruma yönlendirme:** kategori `accepts_submissions=false` ise form yerine `redirect_agency/phone/note` gösterilir, gönderim
  422 `COMPLAINT_CATEGORY_REDIRECTED`. Kategori listesi ve kurum numaraları belediyeyle netleşecek: `TODO(VERİ)`.

### K-042 — Şikayet metni ön denetimi (moderasyon) 🟡
- Başlık, açıklama, adres ve vatandaş yorumları gönderimde otomatik denetlenir: **kırıcı ifade** (kısa, yalnızca ağır küfür listesi;
  Türkçe harf katlama + "l33t" + tekrar harf normalizasyonu; kısa kökler yalnızca tam kelime olarak — "sik" ⊄ "şikayet") ve
  **kişisel veri** (cep telefonu, e-posta, IBAN, kontrol hanesi geçerli TC kimlik no).
- Denetim **reddetmez**, işaretler: şikayet `FLAGGED` olur, birime düşmeden önce moderatör kuyruğuna girer; vatandaşa nazik bir not
  gösterilir (gerekçe kodu gösterilmez). Gerekçe: yanlış pozitif bir yaşlı vatandaşın bildirimini kaybettirmemeli, yalnızca geciktirmeli.
- Hafif hakaretler ("salak", "aptal") listede **yok**: yolu/hizmeti eleştiren meşru şikayetleri gereksiz bekletmemek için.
  Liste belediyeyle birlikte gözden geçirilecek (`TODO(VERİ)`); yapay olarak üretilmez, insan tarafından tutulur.
- `POST /complaints/precheck`: uygulama göndermeden önce uyarı gösterebilir (hiçbir şey kaydedilmez).
- Sabit hat numaraları (0224 …) işaretlenmez: işyeri/kurum numarası olarak meşru kullanılır.

### K-043 — Benzer bildirim ve "Ben de yaşıyorum" 🟡
- Öneri ölçütü: aynı kategori, açık durumda, birleştirilmemiş, gizlenmemiş, son **14 gün**, iğneye **150 m** içinde; en yakın 10.
  Mesafe haversine ile; PostGIS gelene kadar sınırlayıcı kutu + uygulamada kesin mesafe (K-004).
- **Gizlilik:** listede başlık, açıklama, takip no ve sahip **yok**; yalnızca kategori, durum, 10 m'ye yuvarlanmış mesafe, tarih,
  destek sayısı. Başka vatandaşın yazdığı metin, o kişi herkese açık paylaşmayı seçmedikçe (Faz 4) gösterilmez.
- Destek: vatandaş başına bir kez (veritabanı tekil kısıtı, eşzamanlı isteklerde de); kendi bildirimine ve kapanmış bildirime verilemez.
  **5 destekte** NORMAL/LOW öncelik otomatik HIGH olur (bir kez; iç olay olarak kaydedilir). Eşik belediyeyle ayarlanabilir.
- Panelde birleştirme (`duplicate_of`) panel dilimiyle gelir.

### K-044 — Şikayet paneli yetkileri ve iş akışı 🟡
- **Kimler:** `STAFF`, `UNIT_MANAGER` yalnızca kendi birimlerinin şikayetlerini görür/işler; `ADMIN`, `SUPER_ADMIN` hepsini ve birimi
  olmayan (varsayılan birimi tanımsız kategori) şikayetleri görür ve birime yönlendirir. `CONTENT_EDITOR` ve `LIBRARY_STAFF` şikayet
  görmez (403). Kapsam dışı kayıt her işlemde **404** (kimlik numarası yoklanamasın).
- **Müdür ve üstü** (`UNIT_MANAGER`, `ADMIN`, `SUPER_ADMIN`): başka birime taşıma, öncelik, moderasyon kuyruğu, birleştirme.
  `STAFF`: kendi birimi içinde atama (birim personeline), durum, yanıt, iç not.
- **Moderasyon:** `FLAGGED` şikayet birim personeline görünmez ve işlenemez; müdür onaylarsa (`APPROVED`) normal akışa girer,
  gizlerse (`HIDDEN`) vatandaşa nazik bir açıklamayla `REJECTED` olur. Moderasyon kuyruğu: `GET /admin/complaints?moderation=FLAGGED`.
- **Çözüldü / reddedildi** derken vatandaşa açıklama yazmak zorunlu (şeffaflık). Yanıtlar vatandaşa "Belediye" imzasıyla gider;
  personel adı/kimliği vatandaşa hiç gitmez. İç notlar yalnızca panelde.
- **Birleştirme:** yinelenen bildirim `CLOSED` + `duplicate_of`; sahibine kalan bildirimin takip no'su ile açıklama gider ve kalan
  bildirime "Ben de yaşıyorum" desteği olarak sayılır (sinyal kaybolmaz).
- **Vatandaş iletişim bilgisi** (ad, telefon) yalnızca o birimin yetkili personeline ayrıntı ekranında gösterilir; her açılış
  `COMPLAINT_VIEWED` olarak denetim kaydına yazılır. Tüm panel yazma işlemleri `@Audit` ile kayıtlıdır.
- **Bildirimler:** durum değişikliği, yanıt ve birleştirmede vatandaşa bildirim `ComplaintNotifier` üzerinden gider; push modülü
  gelene kadar yalnızca log (metin/kişisel veri içermez).

### K-045 — SLA yükseltme, otomatik kapanış ve yanıt şablonları 🟡
- **Yükseltme:** SLA dolunca (`sla_due_at` geçti, bildirim açık, gizli değil) seviye 1 → birim müdürü(leri)ne bildirim; SLA'dan
  **48 saat** sonra hâlâ açıksa seviye 2 → yönetime (ADMIN) bildirim. Seviye geçişi veritabanında compare-and-set ile yapılır:
  aynı anda iki tarama çalışsa da her seviye bir kez. Yükseltme iç olaydır; vatandaşa gösterilmez.
- **Yeniden açılan** bildirimde seviye 0'a döner ve yeni SLA başlar.
- **Otomatik kapanış:** `RESOLVED` olup **14 gün** içinde puanlanmayan / yeniden açılmayan bildirim sistem tarafından `CLOSED`
  olur (vatandaşın zaman çizelgesinde "SİSTEM" olarak görünür). 14 gün yeniden açma penceresiyle aynıdır (K-041).
- **Çalıştırma:** `npm run complaints:sweep -w apps/api` tek tur çalışır; zamanlayıcı (BullMQ/cron) her **5 dakikada** bir
  çağıracak (zamanlayıcı altyapısı eczane işiyle ortak kurulacak). Tur başına en çok 200 kayıt/adım; birikmişse sonraki tur devam eder.
- **Bildirim kanalı:** `ComplaintNotifier.notifyEscalation` — push/e-posta modülü gelene kadar log. Hangi müdürün/yöneticinin
  alacağı (e-posta mı, panel bildirimi mi) belediyeyle netleşecek: `TODO(VERİ)`.
- **Yanıt şablonları:** birim müdürü kendi biriminin, ADMIN ortak (birimsiz) şablonları yönetir; personel kendi birimi + ortakları
  okur. Silme yok, arşivleme (`active=false`); şablon yalnızca metin önerisidir, gönderilen yanıt yine `replies` ucundan geçer.

### K-046 — Şikayet fotoğrafları: doğrulama, EXIF/GPS temizliği, depolama 🟡
- **Kabul edilen:** JPEG, PNG, WebP; tür dosyanın **baytlarından** anlaşılır (istemcinin bildirdiği tür/dosya adı yok sayılır).
  HEIC, GIF, SVG, PDF reddedilir (415); uygulamalar göndermeden önce JPEG'e çevirir ve sıkıştırır.
- **Sınırlar:** dosya başına 8 MB (aşılırsa 413), istek başına ve bildirim başına en çok 5 vatandaş fotoğrafı; personelin çözüm
  öncesi/sonrası fotoğrafları ayrıca 5'er.
- **Metadata temizliği** (§10.2): yerel bir ayrıştırıcıyla (yerel ikili kütüphane yok) JPEG'de EXIF (GPS dahil), XMP, IPTC ve
  yorumlar; PNG'de metin/eXIf/zaman blokları; WebP'de EXIF/XMP silinir. Piksel verisine dokunulmaz. Konum yalnızca formdaki iğneden
  gelir. **EXIF yönü de silinir:** uygulamalar fotoğrafı dik (döndürülmüş piksellerle) yüklemeli.
- **Depolama:** S3 API (K-019), nesneler **özel**; okumak için 10 dakikalık imzalı bağlantı. Anahtar `complaints/{şikayet-id}/{uuid}.uzantı`
  — dosya adı ya da kişisel bilgi içermez. `STORAGE_DRIVER=disabled` iken yükleme 503 döner, şikayet fotoğrafsız gönderilebilir.
- **Sıra:** fotoğraflar önce doğrulanır (kötü dosya şikayet kaydı oluşturmaz); şikayet kaydedildikten sonra depolama hata verirse
  şikayet geçerli kalır, yanıtta `photoUploadFailed: true` döner ve uygulama `POST /complaints/{id}/photos` ile yeniden dener
  (çevrimdışı kuyruk, §9). Aynı Idempotency-Key ile tekrar, fotoğrafları yeniden yüklemez.
- **Virüs taraması (ClamAV):** her kayıt `scan_status=PENDING` başlar; tarama işi altyapı (kuyruk + ClamAV konteyneri) kurulunca
  eklenecek. O zamana kadar panel taranmamış fotoğrafı `scanStatus` ile gösterir; `INFECTED` olanlar hiç sunulmaz.
  Küçük önizleme (thumbnail) üretimi de aynı işe bırakıldı.
- Bağımlılık: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` (Apache-2.0).

### K-047 — Şikayet raporları ve dışa aktarma 🟡
- `GET /admin/complaint-reports/summary?from&to` (İstanbul günleri, dahil; varsayılan son 30 gün, en çok 366 gün): durum, konu,
  birim, mahalle dağılımı; çözülen sayısı; çözüm süresi (ortalama + medyan saat, gönderimden `resolved_at`'e); **SLA uyum oranı**
  (çözülenlerden SLA bitmeden çözülenlerin payı); şu an SLA'sı geçmiş açık bildirim; memnuniyet (adet, ortalama, 1-5 dağılımı).
  Belediye başkanına sunulacak haftalık/aylık özetin (§16) veri kaynağıdır.
- **Kapsam** gelen kutusuyla aynı (birim personeli kendi birimi, ADMIN hepsi); gizlenen (`HIDDEN`) bildirimler sayılmaz.
- **CSV dışa aktarma** (`export.csv`): Excel'in Türkçe ayarlarında doğrudan açılsın diye UTF-8 BOM + `;` ayırıcı; formül enjeksiyonuna
  karşı `= + - @` ile başlayan hücreler `'` ile etkisizleştirilir. **Şikayet metni, başlık, ad, telefon, konum içermez** (KVKK veri
  minimizasyonu); yalnızca takip no, tarih, konu, birim, mahalle, durum, öncelik, çözüm/SLA tarihi, puan, destek sayısı.
  Her dışa aktarma denetim kaydına yazılır. Satır sınırı 50.000.
- XLSX ve PDF rapor (§8.1) bu verinin üstüne panel tarafında üretilecek.

### K-048 — Vatandaş adına şikayet girişi (telefon / yüz yüze) 🟡
- §9 gereği uygulamayı kullanamayanlar için: personel `POST /admin/complaints` ile `channel=PHONE|WALK_IN` şikayet girer.
  Aynı kurallar geçerli (kategori, kurum yönlendirme, metin ön denetimi, SLA); Idempotency-Key personel başına tekildir.
- **Hesap açılmaz** (açık rıza uygulamada verilir): arayanın cep numarası etkin bir uygulama hesabına aitse şikayet o hesaba
  bağlanır ve vatandaş uygulamada takip eder; değilse ad ve telefon (sabit hat dahil) yalnızca geri arama için şikayette saklanır,
  vatandaş görünümünde ve dışa aktarmada **yer almaz**. Kimin girdiği (`entered_by_id`) ve kanal kaydedilir; giriş denetim kaydına yazılır.
- Çağrı merkezi/ön büro personeli hangi birime düşerse düşsün her konuda giriş yapabilir; şikayet kategorinin birimine gider.
- Saklama: hesapsız girişlerdeki ad/telefon, şikayet kayıtlarının saklama süresine tabidir (belediyeyle netleşecek, §10.1): `TODO(VERİ)`.
- Durum değişikliklerinde hesapsız vatandaşa SMS ile bilgi verilmesi SMS maliyeti nedeniyle şimdilik yok; belediye isterse eklenir.

### K-049 — KVKK × şikayet: dışa aktarma ve anonimleştirme 🟡
- **"Verilerimi indir"** (`GET /me/export`) vatandaşın şikayetlerini içerir: takip no, tür, konu, başlık, açıklama, durum, adres ve
  iğne konumu, puan ve notu, tarihler, **kendi yazdığı** ek bilgiler ve yüklediği fotoğraf sayısı; ayrıca verdiği "Ben de yaşıyorum"
  destekleri (takip no + tarih). Personelin iç notları ve başka kişilerin verisi dahil edilmez (vatandaşın kişisel verisi değil).
- **Hesap silindiği an** şikayet kaydına dokunulmaz (açık iş belediye için sürer); vatandaş artık ona erişemez, personel iletişim
  bilgisini göremez (telefon `deleted_phone_e164`'e taşınmıştır, K-028).
- **30 gün sonra anonimleştirmede** (K-028 işiyle aynı işlemde): şikayet belediye kaydı olarak kalır (takip no, konu, birim, konum,
  durum, tarihler, puan rakamı — istatistik ve mevzuat saklaması için), ama `user_id` boşaltılır; puan notu, idempotency anahtarı,
  iletişim adı/telefonu silinir; zaman çizelgesinde vatandaşın kendi olaylarının `actor_id`'si boşaltılır ve yazdığı metinler
  (ek bilgi, puan notu, yeniden açma gerekçesi) "[kişisel veri silindi]" ile değiştirilir; verdiği destek kayıtları silinir (destek
  sayısı istatistik olarak kalır); fotoğrafların yükleyen bağı kaldırılır.
- **Başlık ve açıklama kalır:** bunlar şikayetin konusudur ve belediyenin saklama yükümlülüğü kapsamındadır; içlerindeki kişisel veri
  zaten ön denetimle işaretlenir (K-042). Saklama süresi ve süre sonunda bunların da silinmesi belediye mevzuatına göre netleşecek:
  `TODO(VERİ)`. Fotoğraf dosyalarının kendisi de aynı saklama kararına bağlı.

### K-060 — Mobil çevrimdışı önbellek: önce anahtar-değer deposunda JSON 🟡
Nöbetçi eczane, pazar takvimi, acil numaralar ve muhtar rehberi gibi herkese açık, küçük listelerin son başarılı yanıtı
telefonda JSON olarak saklanır (`JsonCache`: Android SharedPreferences / iOS NSUserDefaults, kayıt zamanıyla birlikte).
İnternet yokken bu kopya "kaydedilme zamanı" ile gösterilir; eczane listesinde "şu an nöbetçi" ve "24 saatten eski" kontrolleri
telefonda **o anki saate göre yeniden hesaplanır** (kayıtlı liste gece yarısından sonra da doğru kalır).
- Gerekçe: veriler kişisel değil ve birkaç KB; Room (KMP) eklemek KSP + şema göçü getirir, Faz 1 için gereksiz.
- Kişisel veri (randevu, şikayet taslağı, offline kuyruk) bu depoya **konmaz**; Faz 2-3'te Room'a geçilir ve bu karar güncellenir.
- Şema değişince bozulan kayıt sessizce silinir, uygulama çökmez.

### K-061 — Mobil saat dilimi: kotlinx-datetime + Android desugaring ✅
Zamanlar UTC gelir, `Europe/Istanbul` ile gösterilir (CLAUDE.md §4). Türkiye 2016'dan beri sabit UTC+3 olsa da dilim sabit
yazılmaz, platformun tz verisinden okunur (kural değişirse işletim sistemi güncellemesiyle düzelir). kotlinx-datetime Android'de
`java.time` kullandığı ve minSdk 24 olduğu için `androidApp`'te core library desugaring açıldı (`desugar_jdk_libs`).

### K-062 — Hata ekranında "Telefonla ulaşın" → doğrulanmış numaralar listesi 🟡
CLAUDE.md §9 her hata ekranında telefon alternatifi ister. Belediye çağrı merkezi numarası henüz belediyeyle teyit edilmedi
(docs/VERI-KAYNAKLARI.md §4, `TODO(VERİ)`), bu yüzden uygulamaya sabit yazılmaz. "Telefonla ulaşın" düğmesi **Acil ve Önemli
Numaralar** ekranını açar: en üstte uygulamaya gömülü 112 kutusu (K-024, internet olmadan da görünür), altında API'den gelen
ve kaynağı/son kontrol tarihi kayıtlı numaralar (çevrimdışı kopyayla). Çağrı merkezi numarası doğrulanınca bu listeye panelden eklenir;
uygulama değişikliği gerekmez.

### K-063 — Mobil oturum ve "Tüm cihazlardan çıkış" 🟡
- Oturum gerektiren çağrılar `AuthorizedClient`'tan geçer: erişim jetonu eklenir, 401'de yenileme **tek bir `Mutex` arkasında
  bir kez** yapılır (docs/API.md); bekleyen istekler yeni jetonla tekrar dener. Yenileme reddedilirse (geçersiz/yeniden kullanılmış
  jeton, silinmiş hesap) cihazdaki oturum kapanır ve Profil giriş ekranına döner. Ağ hatasında oturum silinmez.
- **Eksik:** CLAUDE.md §5.3 "Tüm cihazlardan çıkış" için API'de uç yok (yalnızca `DELETE /me` tüm oturumları kapatıyor).
  Çalışmayan düğme gösterilmez; API'ye `POST /api/v1/auth/logout-all` (kullanıcının tüm yenileme jetonlarını iptal eder → 204)
  eklendiğinde Profil > Hesap bölümüne düğme konur. Backend tarafına iş olarak bırakıldı.
- "Verilerimi indir" (`GET /me/export`): dosyayı kaydetme/paylaşma platforma özgü (Android SAF / iOS paylaşım sayfası); ayrı dilimde.
### K-051 — Yerel bilgi uçları 🟡
Faz 1, CLAUDE.md §6.2, §6.6, §6.7. Kod: `apps/api/src/markets`, `apps/api/src/local-info`.
- **Semt pazarı:** Haftalık kural (`market_schedule`, 0 = Pazartesi) + gün istisnası (`market_schedule_exceptions`). Aynı güne birden çok
  mevsimlik kural düşerse **en son başlayan** geçerlidir. İstisna yalnızca var olan bir pazar gününü değiştirir (iptal / taşındı / saat
  değişti); takvimde olmayan bir günü pazar günü yapmaz. İptal edilen pazar listeden çıkmaz, `note` ile öne çıkan uyarı olarak gösterilir.
  Saat aralığı yarı açık: açılış dakikasında açık, kapanış dakikasında kapalı. Geçersiz saatli istisna yok sayılır, olağan saat kalır.
- **"Henüz eklenmedi" ile "bugün yok" ayrı:** Takvim panelden girilene kadar `configured: false` döner. Uygulama "Bugün pazar yok"
  demez, "Pazar takvimi henüz eklenmedi" der (CLAUDE.md §0.2). Takvimin kaynağı belediyedir (VERI-KAYNAKLARI §2, `TODO(VERİ)`).
- **Duyuru sırası:** ACİL → KESİNTİ → DUYURU → ETKİNLİK; tür içinde yeni olan önce. Bir etkinlik afişi kesinti uyarısını aşağı itmez.
- **Mahalle süzmesi:** `neighborhoodId` verilirse tüm ilçeye yönelik + o mahalleye yönelik duyurular gelir. Verilmezse (misafir ya da
  mahalle seçmemiş kullanıcı) **hepsi** gelir ve her duyuru hangi mahalleler için olduğunu söyler: mahallesini seçmemiş biri bir kesintiyi kaçırmasın.
  Bitmiş duyuru kimliğiyle açılabilir (eski bildirim bağlantıları), `active: false` işaretlidir.
- **Galeri:** `MEDIA_PUBLIC_BASE_URL` (env, http/https) ayarlanana kadar fotoğraflar `url: null` döner. Fotoğrafçı ve lisans her zaman yanıtta.
- Varsayım: belediyenin geri bildirimiyle (özellikle duyuru sırası ve mahalle süzmesi) değişebilir.

### K-052 — Ana sayfa özeti ✅
`GET /api/v1/home` bugünün pazarını, nöbetçi eczaneleri, en çok 3 duyuruyu ve galeriyi **tek istekte** verir (zayıf ağda tek gidiş-dönüş).
- Gündüz henüz nöbet başlamamışsa "şu an nöbetçi" listesi boştur; özet o zaman **bugün başlayan** nöbetleri verir (`mode: "date"`).
- Bir bölümün kaynağı hata verirse o bölüm `null` olur ve `unavailable` içinde adı geçer; diğer bölümler yine gelir (CLAUDE.md §9, çıkmaz sokak yok).
- Telefonda saklanan mahalle kimliği artık yoksa duyurular tüm ilçe için gelir, istek hata vermez.
- **Konum sunucuya gitmez:** "en yakın eczane" sıralamasını uygulama kendi konumuyla yapar (CLAUDE.md §10.1 veri minimizasyonu).
- Önbellek: `Cache-Control: public, max-age=60, stale-while-revalidate=300` + ETag. Diğer yerel bilgi uçları `max-age=300`.

### K-053 — Yerel bilgi depoları gerçek PostgreSQL'de ✅
Pazar ve yerel bilgi Prisma depoları `*.int.spec.ts` dosyalarında gerçek PostgreSQL'e karşı test edilir. Yöntem K-027'dir
(PR #40, `apps/api/src/testing/db.ts`): her test dosyası kendi geçici veritabanını açar, `prisma migrate deploy` uygular, sonunda siler.
Aynı dosyadaki testler arasında tablolar `testing/truncate.ts` ile boşaltılır.
- Bu makinede Docker yok: boş bir PGlite (`@electric-sql/pglite-socket`, 127.0.0.1) ile denendi. PGlite tek veritabanı sunar;
  "suite başına veritabanı" yerelde aynı veritabanına düşer, CI'daki PostgreSQL'de gerçekten ayrıdır. Yarış testleri yalnızca CI'da anlamlıdır.
- İlk bulgu: `announcements.target_neighborhood_ids` varsayılansızdı; boş bırakılınca NULL oluyor ve tüm ilçe duyuruları mahalle
  süzmesinde kayboluyordu. `@default([])` + eski satırları düzelten migration (20261208200000) eklendi.

### K-064 — Şikayet gönderimi için offline kuyruk (giden kutusu) 🟡
CLAUDE.md §9 ("hiçbir veri sessizce kaybolmasın") ve Faz 3 kabulü ("zayıf ağda gönderim kaybolmaz"):
- Gönderim **ağ hatasıyla** başarısız olursa bildirim telefonda "Gönderilmeyi bekliyor" olarak saklanır ve kullanıcıya açıkça
  gösterilir. Şikayet sekmesi her açıldığında ve "Şimdi gönder" ile yeniden denenir. Her bekleyen bildirim **ilk denemedeki
  `Idempotency-Key` ile** gönderilir: cevabı kaybolan bir gönderim sunucuda ikinci kayıt oluşturmaz.
- Sunucu reddederse (ör. konu başka kurumun, günlük sınır) bildirim kuyrukta "gönderilemedi" olarak kalır; kullanıcı silebilir.
  Sessizce silinmez.
- Saklama yeri: **güvenli depo** (Android Keystore ile şifreli / iOS Keychain), çünkü metin kişisel veri içerebilir (K-060:
  kişisel veri düz depoya konmaz). En çok 10 bekleyen bildirim. Çıkış yapınca kuyruk silinir (başka kullanıcının hesabına gitmesin).
- Arka planda (uygulama kapalıyken) gönderim Android WorkManager / iOS BGTaskScheduler ile ayrı dilimde; fotoğraflar da öyle.

### K-054 — Zamanlanmış işler: BullMQ + Redis, kilit korunur 🟡
- **Tek yer:** her modül tekrarlayan işini `JobRegistry`'ye kaydeder; `JobsModule` uygulama açılınca hepsini başlatır. Eski modül
  başına `setInterval` zamanlayıcıları kaldırıldı.
- **İşler ve sıklıklar:** `retention` (saatte bir, K-028), `slot-generation` (saatte bir), `appointment-reminders` (5 dk),
  `library-housekeeping` (1 dk), `complaint-sla-sweep` (5 dk, K-045), `pharmacy-ingestion` (6 saatte bir = günde 4; izin
  gelene kadar `PHARMACY_SCRAPER_ENABLED` kapalı olduğu için boş döner, K-018).
- **`REDIS_URL` varsa BullMQ:** iş başına bir *job scheduler*; kaç API kopyası çalışırsa çalışsın her aralık kümede **bir kez**
  tetiklenir, hangi kopyanın worker'ı boşsa o çalıştırır (gerçek Redis testinde iki kopya → aralık başına tek çalışma). Kayıttan
  kalkan işlerin zamanlayıcısı açılışta silinir. Başarısız iş yeniden denenmez (bir sonraki aralık zaten çalışır; işler idempotent).
- **Tek kopya kilidi korunur:** her çalışma yine PostgreSQL advisory kilidini alır (K-028); yavaş bir çalışma bir sonrakiyle
  çakışmaz, Redis kesintisinde iki yol aynı anda çalışsa bile tek kopya iş yapar.
- **Zarif bozulma (§14 kaos):** `REDIS_URL` yoksa ya da açılışta Redis 5 sn içinde yanıt vermezse süreç içi zamanlayıcıya düşülür
  (log'a hata yazılır). Redis sonradan çökerse BullMQ yeniden bağlanmayı dener; işler o sürede gecikir ama veri bozulmaz.
- **Entegrasyonda eklenenler (docs/ENTEGRASYON.md):** `complaint-media-scan` (1 dk, K-081), `push-campaigns` (1 dk, K-036) ve
  `event-reminders` (5 dk, K-083), `outage-push` (1 dk, K-086) da bu kayda bağlandı; kütüphane etkinlik bekleme listesi işi `library-housekeeping` içinde (K-037).
  K-036, K-083 ve K-086 dalları kendi `setInterval` zamanlayıcılarıyla yazılmıştı, birleştirmede kayda taşındı.
- Tek seferlik betikler (`complaints:sweep`, `pharmacy:ingest`, `create-staff`, `openapi:export`) zamanlayıcıyı başlatmaz.
- Üretimde Redis için kalıcılık (AOF) ve parola/TLS (`rediss://`) barındırma kararıyla netleşecek; panelden "şimdi çalıştır" ve iş
  sağlık ekranı (`JobsService.runNow`) sonraki dilim.

### K-081 — Şikayet fotoğrafı: arka planda virüs taraması ve küçük resim 🟡
Faz 3, CLAUDE.md §10.2. Kod: `apps/api/src/complaints/media` (`media-processing.service.ts`, `virus-scanner.ts`, `thumbnail.ts`).
K-054 kuyruk dalının (`feat/jobs-bullmq`) üstüne kuruludur: `complaint-media-scan` işi dakikada bir çalışır.
- **Kuyruk = veritabanı:** iş `scan_status IN (PENDING[, UNSCANNED])` ve `scan_attempts < 5` satırlarını en eskiden 50'şer alır. Ayrı mesaj
  kuyruğu yok; Redis düşse de (süreç içi zamanlayıcı) hiçbir fotoğraf kaybolmaz. Danışma kilidi (K-028) tek kopyanın çalışmasını sağlar.
- **ClamAV yoksa** (`CLAMAV_HOST` boş): durum `UNSCANNED`, **asla `CLEAN` değil**; her çalışmada tek uyarı. Tarayıcı sonradan ayarlanınca
  `UNSCANNED` olanlar da taranır. Tarayıcı/depo hatası: sonraki çalışmalarda yeniden denenir, 5. denemede `FAILED` + uyarı.
- **Virüs bulunursa:** dosya ve küçük resim depodan silinir, satır `INFECTED` kalır (görünümlerde zaten gizli), operatöre uyarı (yalnızca
  medya kimliği + imza adı; kişisel veri yok). Vatandaşa ayrıca bildirim gönderilmez.
- **clamd INSTREAM:** baytlar 64 KiB'lik parçalarla TCP'den akıtılır; ortak diske dosya yazılmaz. Yanıt "OK" / "FOUND" dışında bir şeyse
  (ör. boyut sınırı) hata sayılır. ClamAV GPL'dir ama ayrı süreçtir; API'ye bağlanmaz (docs/LISANSLAR.md).
- **Küçük resim:** en uzun kenar 320 px, JPEG %75, anahtar `<asıl anahtar>.thumb.jpg`. Saf JavaScript (jpeg-js, pngjs): `sharp`'ın
  libvips'i LGPL olduğu için kullanılmadı. **WebP için küçük resim üretilmez** (izinli saf JS çözücü yok; uygulamalar JPEG yükler) — istemci
  `thumbUrl: null` görünce asıl fotoğrafı kullanır. Çözme sınırlı (50 MP, 512 MB) → sıkıştırma bombası işi düşürmez. Şeffaf PNG beyaza oturtulur.
- Küçük resim hatası iş hatası değildir: fotoğraf yine `CLEAN`/`UNSCANNED` olur, `thumbKey` boş kalır.
- Dev: `docker compose --profile scan up -d clamav` (infra/docker). Üretimde clamd ayrı konteyner; imza güncellemesi (freshclam) onun işi.

### K-082 — Şikayet bildirimleri: push + uygulama içi "yeni" işareti 🟡
Faz 3, CLAUDE.md §6.4 ("her durum değişikliğinde push + uygulama içi bildirim"). Kod: `apps/api/src/complaints/complaint-notifier.ts`.
- **Ne zaman:** durum değişikliği (personel, atama, ret/gizleme, **sistemin otomatik kapatması** dahil), belediye yanıtı, birleştirme.
  Vatandaşın kendi yaptığı (yeniden açma, ek bilgi) bildirim üretmez. SLA yükseltmesi personele gider; panelde push cihazı olmadığı için
  e-posta adaptörü gelene kadar günlüğe yazılır.
- **Push:** mevcut `UserNotifier` ile, `complaintUpdates` konusu (varsayılan açık, K-029). Metin yalnızca takip no + durum adı + kısa
  yönlendirme; başlık/açıklama/adres **asla** (kilit ekranında görünür). Veri: `{ type: "complaint", id, trackingNo }` (derin bağlantı).
  Teslim FCM adaptörü gelince gerçekleşir (K-032); şimdilik `LogPushSender`.
- **Uygulama içi:** ayrı bir gelen kutusu tablosu yerine şikayet satırında iki zaman: `citizen_update_at` (bildirim üretilen son değişiklik)
  ve `citizen_seen_at` (vatandaşın ayrıntıyı son açışı). `hasUpdate = update > seen`. Mobildeki "Bildirimlerim" listesi bunu rozet olarak
  gösterir; push kapalı ya da teslim edilemese de değişiklik kaybolmaz. Bu iki sütun `updated_at`'i değiştirmez (panel sıralaması bozulmaz).
  Genel bir bildirim kutusu (duyurular, randevular) gerekirse bildirim merkezi kapsamında ayrıca kurulur.
- Hesabı olmayan vatandaş adına girilen şikayette (K-048, `user_id` boş) bildirim yok; vatandaşa telefonla dönülür.
- Push/işaret hatası durum değişikliğini geri almaz.

### K-034 — Tüm cihazlardan çıkış ✅
CLAUDE.md §5.3, mobil K-063'ün beklediği uç: `POST /api/v1/auth/logout-all` (vatandaş erişim jetonu gerekir) → kullanıcının **tüm vatandaş** yenileme jetonlarını iptal eder, 204. Panel (personel) oturumlarına dokunmaz. Erişim jetonları en çok 15 dk daha geçerli kalır (jeton kara listesi tutulmaz; kısa ömür bilinçli tercih). Hesap silmeden farkı: hesap ve veriler kalır, yeniden giriş normal çalışır.

### K-101 — HTTP sertleştirme: başlıklar, CORS, gövde sınırı, önbellek, log maskeleme ✅
CLAUDE.md §10.2 için `apps/api/src/app.setup.ts` (tüm uygulama, e2e testleri ve OpenAPI betiği aynı kurulumu kullanır):
- **helmet:** JSON API hiçbir şey yüklemez → `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'`.
  Swagger UI yalnızca üretim dışında açık olduğundan orada helmet'in varsayılan CSP'si kullanılır. HSTS 1 yıl + alt alan adları,
  `Referrer-Policy: no-referrer`, `X-Powered-By` yok.
- **CORS:** `CORS_ORIGINS` listesiyle **birebir** eşleşme (joker, önek, yol yok; ortam doğrulaması `*`, yol ve sondaki `/`'yi
  reddeder; üretimde yalnızca https). İzinsiz kaynağa CORS başlığı gönderilmez; istek hata değildir (mobil uygulama ve panelin
  sunucu tarafı köprüsü CORS'tan etkilenmez). Yöntemler ve başlıklar API'nin kullandıklarıyla sınırlı; ön uçuş 10 dk önbellekte.
- **Gövde sınırı:** JSON 100 kB (en büyük gövdeler toplu masa ekleme ve haftalık şablonlar, bunun çok altında), form 10 kB.
  Fotoğraflar multipart ve kendi sınırlarıyla (8 MB/dosya). Aşımda **413 `PAYLOAD_TOO_LARGE`**, bozuk JSON'da 400
  `VALIDATION_FAILED`; her ikisi de standart `{ code, message, requestId }` gövdesiyle (Express'in HTML hata sayfası değil).
- **Önbellek:** her yanıtın varsayılanı `Cache-Control: no-store`; yalnızca açıkça işaretlenen genel uçlar (eczane, pazar,
  duyuru…) `public` önbelleğe girer. Kişisel veri paylaşımlı önbellekte/CDN'de kalmaz.
- **Log maskeleme:** telefonlar son 2 hane dışında `*` (mevcut `RedactingLogger`); artık `Error` nesnelerinin mesajı ve yığın izi
  de maskelenir (ör. veritabanı kısıt hatasında geçen numara). JSON (üretim) modunda da test edildi.

### K-035 — Panel gösterge özeti ✅
`GET /api/v1/admin/dashboard/summary?date=` (CLAUDE.md §8.1): seçilen yerel günün randevuları (toplam / bekleyen / tamamlanan / gelmedi / iptal), o gün gelen şikayetler, açık ve SLA'sı aşılmış şikayetler, moderasyon bekleyenler, son 30 günde çözülen şikayetlerin memnuniyet ortalaması. **Birim kapsamı** (K-026): STAFF / UNIT_MANAGER / LIBRARY_STAFF yalnızca kendi birimleri; ADMIN / SUPER_ADMIN tümü ve henüz birime yönlendirilmemiş şikayetler; CONTENT_EDITOR birim verisi görmez (403). Uzun dönem istatistik, mahalle/kategori dağılımı ve dışa aktarma `/admin/complaint-reports` uçlarında kalır; bu uç onları tekrarlamaz. Isı haritası verisi ayrı dilim.

### K-080 — Panel içerik yönetimi API'si 🟡
Faz 1, CLAUDE.md §6.6, §6.7, §7, §8.1. Kod: `apps/api/src/content-admin`. Uçlar: `docs/API.md` "Panel içerik yönetimi".
- **Yetki:** CONTENT_EDITOR, ADMIN, SUPER_ADMIN. İçerik ilçe genelidir; birim kapsamı uygulanmaz (eczane düzeltmesiyle aynı, K-050).
- **Denetim:** her yazma, değişen alanların önce/sonra hâliyle `audit_logs`'a **aynı veritabanı işleminde** yazılır (K-050 yöntemi).
  Değişiklik yoksa (aynı değerler) yazma ve denetim satırı oluşmaz.
- **Önbellek:** okuma uçları sunucuda kopya tutmaz (her istek PostgreSQL'e gider), bu yüzden kaynak sunucu yanıtı yazmadan hemen sonra
  günceldir. Eskiyebilecek olan CDN/ters vekil kopyasıdır (`max-age` 60–300 sn). Yazmadan sonra `ContentCacheInvalidator.invalidate(alan)`
  çağrılır; şimdilik yalnızca günlüğe yazar. Barındırma/CDN seçilince (K-009) temizleme adaptörü bu arayüzü uygular. Temizleme hatası
  kaydedilmiş değişikliği geri almaz.
- **Kaynak zorunluluğu (§0.2):** pazar, acil numara ve mahalle kayıtları `source` + `sourceCheckedOn` (gelecekte olamaz) ister. Acil numara
  değişirse ya da muhtar bilgisi değişirse **yeni kontrol tarihi** zorunludur: eski "doğrulandı" tarihi yeni numaraya taşınmaz.
- **Pazar istisnası:** türü neyi gerektiriyorsa yalnızca onu saklar (iptalde taşınma adresi tutulmaz). Tarih bugünden −31…+366 gün
  (yanlış yıl yazımı yakalanır). Aynı güne ikinci istisna yerine var olan düzeltilir. Aynı gün + aynı başlangıç tarihli iki kural
  belirsiz olduğu için reddedilir; farklı başlangıçlı mevsimlik kurallar serbesttir (K-051: en son başlayan geçerli).
- **Duyuru bildirimi:** panel `requestPush` ile bildirim **ister**, `announcements.push_requested_at` dolar. Göndermeyi bildirim merkezi
  (kimlik/bildirim ajanı) yapar: `push_requested_at IS NOT NULL AND push_sent_at IS NULL AND publish_start_at <= now()` olanları hedef
  mahallelere gönderip `push_sent_at` yazar. Gönderilmemiş istek geri çekilebilir; gönderilmiş olan geri alınamaz (`ANNOUNCEMENT_PUSH_SENT`).
  Duyuru silme yumuşaktır (`deleted_at`).
- **Galeri:** dosya vatandaş fotoğraflarıyla aynı doğrulamadan geçer (K-046: bayt imzası, EXIF/GPS/XMP silinir). Fotoğrafçı ve lisans
  zorunlu; izne dayalı lisans (`MUNICIPALITY_PERMISSION`, `CONTEST_CONSENT`) iznin kaydını (`licenseNote`), açık lisans (CC) özgün bağlantıyı
  (`sourceUrl`) ister. Silme kaydı ve dosyayı kaldırır (izin geri çekilirse); denetim satırı kalır.
- **Mahalle silinmez:** kullanıcılar, pazarlar, şikayetler bağlıdır. Ad düzeltilebilir.
- Varsayım: kategori adları (acil numara `category`) serbest metin; belediyeyle liste netleşince enum'a çevrilebilir.


### K-108 — Kütüphane kurallarının herkese açık özeti ✅
Mobil ajanın önerisi: `GET /api/v1/library/units/{unitId}/rules` (girişsiz, `Cache-Control: public, max-age=300`).
- Döner: açılış/kapanış, rezervasyon ızgarası, tek seferde en uzun süre, günlük sınır, kaç gün ilerisi, QR giriş penceresi
  (−5/+15 dk), gelmeme kuralı (sayı, pencere, kısıt süresi), sınav dönemleri ve **bugün geçerli** sınırlar (`today`; sınav
  dönemi varsa onun değerleri). Kişisel veri yok.
- Kütüphane olmayan birim (masası/odası yok) 404. Değerler K-033 varsayımlarıdır (`TODO(VERİ)`): kütüphane teyit edince panelden
  (`PUT /admin/library/units/{id}/rules`) güncellenir, uygulama güncellemesi gerekmez.
- `packages/api-contract/openapi.json` bu dalda yeniden üretilmedi (K-103'teki dalla çakışmasın); birleştirmelerden sonra
  `npm run openapi:export` tek seferde çalıştırılmalı.

### K-100 — Yetki envanteri ve IDOR taraması ✅
CLAUDE.md §10.2 ("A, B'nin kaydını görebilir mi?") için iki katmanlı test:
- **Rota envanteri** (`apps/api/src/authz/route-inventory.spec.ts`): kaynak ağacındaki tüm controller'lar taranır; her rotanın
  yetki kararı bilinçli olmalıdır. Herkese açık rotalar elle yazılmış bir listededir (liste eskirse de test kırılır); yalnızca
  okuma (GET) ve giriş adımları açık olabilir. `/admin/*` yalnızca personel jetonu, diğerleri yalnızca vatandaş jetonu alır.
  `:unitId` içeren personel rotaları birim kapsamını korumada (guard) denetler. Rol adı vermeyen personel rotaları yalnızca
  kişinin kendi panel hesabı uçlarıdır. Henüz main'de olmayan dalların açık rotaları (`feat/library-events`) "bekleyen" listededir.
- **IDOR e2e** (`apps/api/src/authz/idor.int.spec.ts`, gerçek PostgreSQL): modül testlerinde uçtan uca kapsanmayan uçlar —
  vatandaş şikayetine yazma uçları (ek bilgi, puan, yeniden açma, fotoğraf), panelde başka birimin şikayeti (görme, atama, durum,
  yanıt, not, öncelik, moderasyon, birleştirme, gelen kutusu, rapor ve CSV), başka birimin yanıt şablonu, hizmet şablonu,
  slot üretimi, telefonla randevu, kütüphane masası ve personel yönetimi.
- Kural: başkasının kaydı **404** (kimlik yoklanamasın), başka birimin birim rotası **403** (guard, aramadan önce reddeder);
  yalnızca yöneticiye açık işlemler düz personeli rolden ötürü her kimlik için aynı **403** ile reddeder (yoklama yok).
- Bulgu: açık bir IDOR bulunmadı. `PATCH /admin/units/:unitId` yalnızca yöneticilere açıktı ama birim kapsamı guard'da
  yoktu; tutarlılık için eklendi (ADMIN/SUPER_ADMIN tüm birimlere erişir, davranış değişmez).

### K-102 — Gözlemlenebilirlik: /metrics, erişim logu, istek kimliği, hata izleme kapısı ✅
CLAUDE.md §11 için `apps/api/src/observability/`:
- **`GET /metrics`** (Prometheus, `prom-client`, Apache-2.0): `/api/v1` dışında. `Authorization: Bearer $METRICS_TOKEN`
  ister; jeton tanımlı değilse ya da yanlışsa bilinmeyen yol gibi **404** döner. Ters vekil `/metrics`'i internete hiç
  açmamalı; Prometheus iç ağdan kazır (`infra/monitoring/prometheus.yml`).
- Ölçüler: `kestelim_http_requests_total{method,route,status}`, `kestelim_http_request_duration_seconds{method,route,status_class}`
  (kovalar SLO'ya göre: 0,1 s ve 0,4 s sınırları var) + Node süreç ölçüleri. **Etiketler rota şablonudur**
  (`/api/v1/appointments/:id`); ham URL, kimlik, takip no ya da sorgu dizesi ölçü deposuna girmez. Eşleşmeyen yollar `unmatched`.
- **Erişim logu:** istek başına tek yapılandırılmış satır (`method, route, status, ms, requestId`); gövde ve sorgu dizesi yok.
  Üretim/staging'de loglar zaten JSON (`RedactingLogger`). Testlerde varsayılan kapalı (`ACCESS_LOG`).
- **İstek kimliği:** mevcut `X-Request-Id` (gelen geçerliyse korunur, yoksa üretilir); hata gövdesinde, erişim logunda ve hata
  raporunda aynı kimlik.
- **Hata izleme (Sentry) kapısı:** `ErrorReporter` soyutlaması; `SENTRY_DSN` yoksa no-op. DSN verilirse `@sentry/node`
  çalışma anında yüklenir; paket kurulu değilse uyarı loglanır ve hatalar yalnızca loglanır. Şimdilik bağımlılık **eklenmedi**:
  hesap (ya da KVKK'ya uygun kendi barındırılan eşdeğer, ör. GlitchTip) belediye/barındırma kararıyla gelir (`TODO`).
  Yalnızca 5xx hatalar, maskelenmiş mesajla, rota şablonu ve istek kimliğiyle gönderilir; `sendDefaultPii: false`.

### K-103 — Panel için API sözleşmesi: yanıt şemaları, tek personel ucu, gerçek istemci IP'si ✅
Panel ajanının notları (K-070, K-072, K-074) üzerine:
- **OpenAPI yanıt şemaları:** `GET/POST/PATCH /admin/staff…`, `reset-password`, `reset-2fa`, `unlock`, `GET /admin/audit-logs`,
  `GET /admin/units`, `GET /admin/units/{unitId}/services`, `GET /admin/units/{unitId}/appointments` (günlük liste) ve
  `PUT /admin/services/{id}/templates` artık DTO'larla belgeli; `packages/api-contract/openapi.json` yeniden üretildi. Panel
  tiplerini sözleşmeden üretebilir. Bir test bu şemaların belgede kaldığını denetler (`openapi-contract.int.spec.ts`).
  Sözleşme dosyasının kodla birebir aynı olduğunu zorlayan bir "kayma" testi **eklenmedi**: birleşmeyi bekleyen çok sayıda
  dal rota ekliyor; her birini kırmamak için yeniden üretim birleştirme sonrası tek seferde yapılmalı (`npm run openapi:export`).
- **`GET /admin/staff/{userId}`** (ADMIN, SUPER_ADMIN): listedeki aynı şekil; vatandaş hesabı ya da bilinmeyen kimlik 404.
  ADMIN yönetici hesaplarını görebilir (listede de görüyor); değiştiremez (K-030 kuralları).
- **İstemci IP'si:** panel API'yi kendi sunucusundan çağırıp tarayıcının `X-Forwarded-For`'unu iletir. `TRUST_PROXY` artık
  `false` | `true` (1 atlama, eski davranış) | atlama sayısı | IP/CIDR listesi (`loopback`, `linklocal`, `uniquelocal` adlarıyla)
  alır. **Üretim önerisi:** yük dengeleyici ve panel iç ağdaysa `TRUST_PROXY=loopback,uniquelocal` (ya da tam iç CIDR'lar):
  Express sağdan ilk güvenilmeyen adresi alır; istemcinin uydurduğu `X-Forwarded-For` en solda kalır, işe yaramaz. Bu IP
  OTP ve personel girişi hız sınırlarına ve denetim kaydına gider. Ayrı, imzalı bir "istemci IP" başlığı gerekmedi.
  `TODO`: barındırma seçilince gerçek ağ aralıkları `.env`'e yazılmalı.

### K-109 — Panel randevu yönetimi için eksik uçlar (panel K-075) ✅
- `GET /admin/services/{id}` (masa rolleri): hizmet + haftalık şablonlar; başka birimin hizmeti 404.
- `GET /admin/units/{unitId}/slot-exceptions?from=&to=` (masa rolleri, birim kapsamı guard'da): kapanışlar; varsayılan "şu andan sonra".
- `DELETE /admin/slot-exceptions/{id}` (birim müdürü, yönetici; denetim kaydı `SLOT_EXCEPTION_DELETED`): kapanış kalkar, **gelecekteki**
  slotlar yeniden açılır; başka bir kapanışın hâlâ kapsadığı slotlar kapalı kalır. Kapanışın iptal ettiği randevular **iptal
  kalır**: vatandaşa iptal bildirimi gitti; sessizce geri açmak daha kafa karıştırıcı olur, isteyen yeniden randevu alır.
- Hizmet adı çakışması artık `SERVICE_NAME_TAKEN` (409); birim adı çakışması `UNIT_NAME_TAKEN` olarak kalır.
- Birim/hizmet yanıt şemaları K-103'te eklenmişti; bu dal onun üstüne kurulu, `openapi.json` yeniden üretildi.

### K-107 — Demo verisi: etiketli, kişisiz, eczanesiz ✅
CLAUDE.md §13 Faz 5 "sahte-olmayan ama kişisel veri içermeyen demo verisi" ile §0.2 "uydurma veri yok" birlikte şöyle uygulanır:
- Akışları göstermek için gereken **uydurma** kayıtların (birim, hizmet, haftalık şablon, kütüphane masaları, şikayet kategorileri,
  pazar yeri, duyurular, mahalleler) hepsi `[DEMO]` ile başlar; adresler "gerçek bir adres değildir" der. Gerçek kurum adı,
  kişi adı ya da telefon uydurulmaz. Belediyenin gerçek müdürlük adları (BIRIM-ENVANTERI.md) teyit edilmediği için kullanılmadı.
- **Kişisel veri yok:** vatandaş hesabı ve telefon eklenmez; muhtar bilgisi eklenmez.
- **Nöbetçi eczane eklenmez** (güvenlik: yanlış "açık eczane" bilgisi zarar verebilir). Gösterimde panelden elle nöbet girişi yapılır.
- Gerçek ve doğrulanmış tek veri: acil numaralar 112 / 185 / 186 (K-024), kaynak ve kontrol tarihiyle; şikayet formundaki
  "başka kurum" yönlendirmesi de UEDAŞ 186'yı kullanır.
- Koruma: `NODE_ENV=production` ve adında `demo` geçmeyen veritabanı reddedilir. Sabit kimliklerle upsert: tekrar çalıştırmak çoğaltmaz.

### K-105 — Yedekleme: pg_dump + age (açık anahtar), 30 gün saklama, haftalık geri dönüş tatbikatı ✅
- `infra/backup/backup.sh`: `pg_dump -Fc` çıktısı doğrudan **age** ile şifrelenir (düz döküm diske yazılmaz), `.sha256` yanında,
  izin 0600, 30 günden eski dökümler silinir (en yenisi hiçbir zaman).
- **Neden age + açık anahtar** (GPG ya da simetrik parola yerine): yedek sunucusu ele geçirilse bile dökümler açılamaz, çünkü
  gizli anahtar orada değildir; parolanın cron ortamında durması gerekmez. age tek, küçük, denetlenmiş bir araç (BSD-3).
  Birden çok alıcı anahtarı desteklenir (anahtar sahibi yoksa diğeri açar).
- `restore.sh` yalnızca **boş** veritabanına, tek transaction'da, sağlama toplamı doğrulanınca yükler.
- `drill.sh`: yedek al → geçici veritabanına yükle → her tablonun satır sayısını ve migration geçmişini karşılaştır → sil.
  Yerel PostgreSQL'de gerçekten koşuldu (RUNBOOK'taki kayıt). `test.sh` hata yollarını sınar (yanlış anahtar, oynanmış dosya,
  dolu hedef, yedek sunucusunda gizli anahtar, saklama süresi).
- RPO ≤ 24 sa / RTO ≤ 2 sa öneridir; sözleşmede netleşir. WAL arşivleme ileride.

### K-104 — Yük testi: k6 betikleri ve ilk küçük ölçekli koşum ✅
- Betikler `infra/k6/` (randevu yarışı, OTP yoğunluğu, ana sayfa); sonuçlar `docs/YUK-TESTI.md`. k6 bir araçtır, depoya
  eklenmez (AGPL ikili dosyası dağıtılmaz).
- Kimlikli senaryolar için yük kullanıcıları SQL ile, **sabit kimliklerle** ve `[YÜK TESTİ]` etiketiyle yalnızca adında
  `load|test|k6` geçen veritabanına eklenir; k6 jetonu yerel API'nin sırrıyla imzalar. Üretime ya da staging'e karşı kimlikli
  yük testi bu yöntemle **yapılmaz** (sır kopyalanmaz); Faz 5'te ayrı bir yük ortamı kurulur.
- İlk koşum geliştirme kabında (4 vCPU, API + PostgreSQL + k6 aynı makinede): 1000 eşzamanlı denemede çift rezervasyon **0**,
  5xx **0**. Ölçülmeyen her şey belgede "ölçülmedi" diye işaretli. Bulgu: DB havuzu boyutu yapılandırılamıyor (`TODO`).

### K-106 — Bağımlılık taraması: üretim ağacında yüksek/kritik bulgu 0 kuralı 🟡
- **CI kuralı:** `api` işinde `npm audit --omit=dev --audit-level=high`: üretime giden bağımlılıklarda yüksek ya da kritik bulgu
  varsa iş kırmızı olur. (GitHub Actions şu an faturalandırma yüzünden çalışmıyor; yerelde aynı komut 0 ile çıkıyor.)
- **2026-12-11 değerlendirmesi:**
  - Üretim ağacında 3 yüksek bulgu tek zincirdi: `prisma@7.10.1 → @prisma/config → effect@3.20.0`
    (GHSA-7589-6fvf-x4pw, `Schema.TemplateLiteral` ReDoS). Erişilebilirlik düşük (yalnızca Prisma CLI'nin kendi yapılandırma
    dosyasını okurken, kullanıcı girdisi yok) ama `npm audit`'in önerdiği çözüm Prisma 6'ya **geri** gitmekti. Bunun yerine
    kök `package.json`'da `overrides: { effect: 3.22.6 }` (aynı ana sürüm, aynı bağımlılıklar). `prisma validate`, `generate`,
    `migrate deploy` ve API test takımı bu sürümle yeşil. Prisma `effect`'i kendisi güncelleyince override kaldırılmalı.
  - Geriye 19 **orta** bulgu kaldı, hepsi **yalnızca geliştirme** araçlarında (jest zinciri, `@nestjs/cli` içindeki `glob`/`minimatch`).
    Üretim imajına girmezler; düzeltme ana sürüm yükseltmesi istiyor. Dependabot güncellemeleriyle izlenecek, CI'ı kırmaz.
- **Gizli anahtar taraması:** CI'daki gitleaks işi (varsayılan kurallar) yerinde. Yerel tarama (gitleaks 8.24.3, main geçmişi)
  2 bulgu verdi: eski bir commit'te (`b08ce5cc`) `apps/api/src/account/account.int.spec.ts` 161 ve 167. satırlar,
  `generic-api-key` kuralı; satırlar test rota listesidir, gerçek sır değildir (yanlış pozitif). Proje özel kuralları ve bu
  bulguların `.gitleaksignore`'a eklenmesi **kullanıcı kararına bırakıldı** (tarayıcı ayarını gevşeten değişiklik; Açık Sorular).

### K-070 — Panel oturumu ve personel girişi arayüzü ✅
(K-070…K-079 panel arayüzü oturumuna ayrıldı.)
- **Jetonlar tarayıcı JavaScript'ine hiç girmez.** Panel (Next.js) API'ye kendi sunucusundan konuşur: tarayıcı yalnızca
  panelin `/bff/*` yollarını çağırır. Erişim, yenileme ve giriş adımı (challenge) jetonları `httpOnly`, `SameSite=Strict`
  çerezlerde; HTTPS'te `Secure` + `__Host-` ön eki (alt alan adı çerezi ezemez). XSS olsa bile jeton çalınamaz.
  Çerez ömürleri API'nin yanıtından: erişim çerezi jetondan 30 sn önce düşer, yenileme çerezi jetonla birlikte (12 saat, K-030).
- **CSRF:** her durum değiştiren `/bff/*` isteğinde (POST/PATCH/PUT/DELETE) `Origin` panelin kendi kökeni olmalı ve
  `x-csrf-token` başlığı `kt_csrf` çerezine eşit olmalı (double-submit; bu çerez okunabilir ama başka site okuyamaz).
  `SameSite=Strict` ek katmandır. Ters vekil arkasında köken `ADMIN_PUBLIC_ORIGIN` ile verilir.
- **Kapı ve sessiz yenileme `src/proxy.ts`'te** (Next 16'da `middleware` → `proxy`): giriş adımları dışındaki her sayfa ve
  `/bff/*` oturum ister; sayfalar `/login?next=…`'e yönlenir (`next` yalnızca aynı site yolu, açık yönlendirme yok).
  Erişim çerezi düşmüşse yenileme çerezi ile **jeton başına tek** yenileme yapılır; aynı anda gelen istekler aynı cevabı
  bekler ve 30 sn boyunca yeniden kullanır. Sebep: yenileme jetonu döner, eski jetonun ikinci kullanımı tüm oturum ailesini
  iptal eder (K-030). Bu kilit süreç içidir: panel birden çok kopyayla çalışırsa yük dengeleyicide oturum yapışkanlığı
  (sticky) gerekir ya da kilit Redis'e taşınır.
- **Giriş akışı:** e-posta + parola → ilk girişte karekod (SVG panel sunucusunda `qrcode` kütüphanesiyle üretilir; sır
  üçüncü taraf bir karekod servisine gitmez) + elle giriş anahtarı → ilk kod → 10 kurtarma kodu **bir kez** (kopyala /
  .txt indir / "kaydettim" onayı olmadan devam yok) → panel. Sonraki girişlerde 6 haneli kod ya da kurtarma kodu; kurtarma
  koduyla girilince kalan kod sayısı gösterilir. `mustChangePassword` olan hesap panelin hiçbir sayfasını göremez,
  parola değişimine yönlenir; değişince API tüm oturumları kapatır, panel çerezleri siler ve yeniden giriş ister.
- **Hata metinleri** API `code`'una göre panelde Türkçe (`src/lib/api/errors.ts`); bilinmeyen kodda API'nin `message`'ı.
- **Testler:** birim (çerez, CSRF, tek seferde yenileme, güvenli `next`, hata metinleri) + Playwright uçtan uca
  (`npm run test:e2e -w apps/admin`): üretim derlemesi + sahte API ile ilk giriş/TOTP kurulumu/kurtarma kodları/zorunlu
  parola değişimi/yenileme/CSRF/çıkış/kurtarma koduyla giriş. Sahte API `packages/api-contract/openapi.json`'daki
  şekillere göre yazıldı; gerçek API'ye karşı koşum Faz 5 yük/güvenlik testlerinde. Playwright projeye bağımlılık olarak
  eklenmedi (ortamdaki Chromium'la sürüm uyumu); CI'da e2e için ayrı iş gerekir.
- **API için not (API ajanına iletilecek, panel kodu değil):** panel API'yi kendi sunucusundan çağırdığı için API, bütün
  personel girişlerini panel sunucusunun IP'sinden görür; K-030'daki IP başına giriş sınırı (15 dk'da 30) o zaman tüm
  personeli birlikte sayar ve denetim kaydına yanlış IP yazılır. Panel gelen `x-forwarded-for` ve `user-agent`
  başlıklarını API'ye aynen iletir. Üretimde API'nin `TRUST_PROXY` ayarı (şu an tek atlama, `trust proxy = 1`) yük
  dengeleyici + panel zincirine göre ayarlanmalı ya da API panelden gelen istemci IP'sini ayrı, imzalı bir başlıkla almalı.
  `TODO`: dağıtım şeması (K-009) netleşince karar.

### K-071 — Panel iskeleti: rol bazlı menü ve `/bff/api` ✅
- **Menü = API'nin izin verdiği.** `src/lib/nav/menu.ts`'teki her girdinin rol listesi, o ekranın çağırdığı uçların
  `@StaffAuth` listesiyle aynı: randevu ve şikayet STAFF/UNIT_MANAGER/ADMIN/SUPER_ADMIN; kütüphane LIBRARY_STAFF + yöneticiler;
  eczane düzeltme CONTENT_EDITOR + yöneticiler; personel ve denetim kaydı yalnızca ADMIN/SUPER_ADMIN; Ana sayfa ve Hesabım herkese.
  Gizlemek güvenlik değil düzendir; yetki her istekte API'de denetlenir. Bilinmeyen rol (ör. vatandaş jetonu) menü görmez.
  Ekranı henüz yazılmamış girdi (`ready: false`) gösterilmez; boş sayfa yok.
- **Birim kapsamı:** birime bağlı roller (STAFF, UNIT_MANAGER, LIBRARY_STAFF, CONTENT_EDITOR) kenar çubuğunda kendi birimlerini
  görür (`GET /admin/units` kapsamlı döner); ADMIN/SUPER_ADMIN "Tüm birimler". Birim adı alınamazsa sayfa bozulmaz, not düşülür.
  CONTENT_EDITOR `GET /admin/units`'e yetkili değil (DESK listesi), birim adları onda gösterilmez.
- **`/bff/api/*` genel köprüsü:** tarayıcıdan gelen istek yalnızca `/api/v1/admin/<...>`'e iletilir; `admin/auth/*` ve
  vatandaş uçları 404 (oturum uçları yalnızca kendi `/bff/auth/*` yollarından, jetonu çerezde tutarak). `..`, boş ya da `/`
  içeren parça reddedilir. Gövde (JSON, multipart) ve yanıt (JSON, CSV, `content-disposition`) olduğu gibi geçer;
  `Idempotency-Key` iletilir. Oturumsuz istek yönlendirme değil 401 JSON alır.
- **Durumlar ve erişilebilirlik:** her panel sayfasında Türkçe yükleniyor iskeleti (`loading.tsx`), hata ekranı (tekrar dene +
  ana sayfa + destek numarası), bulunamadı ve yetkisiz ekranları; "İçeriğe geç" bağlantısı ilk odak; etkin menü
  `aria-current="page"`; telefon genişliğinde menü düğmesi `aria-expanded` ile, yatay kaydırma yok (e2e).
- **Hesabım:** e-posta/rol, parola değiştirme bağlantısı, kalan kurtarma kodu (3 ve altında uyarı), TOTP koduyla yeni kurtarma
  kodları (bir kez gösterilir).
- **"Menü = API" artık testle kanıtlanır** (2026-12-18, dal `feat/admin-role-matrix`; yeni K numarası almadı, bu kararın testi):
  `src/lib/nav/menu.contract.test.ts` API kaynaklarındaki `@StaffAuth` listelerini okur (`api-routes.ts`, derleyicisiz metin okuması; okuyamadığı biçimde
  test düşer) ve her menü girdisinin rollerinin, ekranın çağırdığı **her** uca (okuma + düğmeler) dahil olduğunu; müdür/yönetici kapılarının
  (`canManageAppointments`, `canEditUnits`, `canManageComplaints`, ana sayfa özeti) API listeleriyle birebir aynı olduğunu denetler. Panel API'den dar
  olabilir ama yalnız yazılı gerekçeyle (`NARROWER`: kütüphane görevlisi randevu masasını görmez, kütüphane ekranından çalışır).
  `e2e/role-matrix.e2e.ts` altı rolün her biri için: menü tam `menuFor(role)`; her ekran ve alt ekran ya açılır ya "yetkiniz yok" der; yetkisiz ekran
  API'ye o modül için **hiç istek atmaz**; rol düğmeleri (randevu ayarları, yanıt şablonları) kapıya uyar; elle `/bff/api` ile atılan yetkisiz okuma
  ve yazma API'de 403 alır; bilinmeyen rol menü görmez. Sahte API `GET /admin/units`'te CONTENT_EDITOR'a gerçek API gibi 403 verir.

### K-072 — Panel: personel ve rol yönetimi, denetim kaydı görüntüleyici ✅
- **Form yalnızca API'nin kabul edeceğini sunar** (`src/lib/staff/rules.ts`, K-030 kuralları): ADMIN rol listesinde yönetici
  rolleri yok; ADMIN yönetici hesabını, kimse kendi hesabını düzenleyemez (salt okunur + açıklama). Birim seçimi
  STAFF/UNIT_MANAGER/LIBRARY_STAFF için zorunlu, CONTENT_EDITOR ve yöneticilerde gizli. PATCH yalnızca değişen alanları
  gönderir (denetim kaydında gürültü olmasın). Son söz API'de.
- **Geçici parola bir kez gösterilir** (hesap açılışı ve "Geçici parola ver"); kopyala düğmesi, "yüz yüze ya da telefonla
  iletin" ve K-030'daki bilinen risk uyarısı. Parola, 2FA sıfırlama ve kilit açma satır içi onay ister (modal yok;
  klavye/ekran okuyucu sırası basit kalır).
- Durumlar ikon + metin rozetleri: Askıda, Kilitli, 2FA kurulmadı, Geçici parola, Etkin.
- **Denetim kaydı:** süzgeç (kişi, işlem kodu, kayıt türü/numarası, Istanbul günü aralığı → UTC sınırları) GET formu
  olarak adrese yazılır (paylaşılabilir bağlantı); anahtar sayfalama (`before`), 50'şer. İşlemi yapan kişinin adı personel
  listesinden; kaydı silinmiş kişi "bilinmeyen kullanıcı", `actorId` boş ise "Sistem". Değişiklik (`diff`) açılır JSON.
- **API eksikleri (API ajanına):** tek personel için GET ucu yok (ayrıntı sayfası listeyi çekip süzüyor; personel sayısı
  onlarla sınırlı olduğu için şimdilik yeterli). `GET /admin/staff` ve `/admin/audit-logs` yanıt şemaları OpenAPI'de yok
  (`packages/api-contract` boş 200 gösteriyor); panel tipleri servis koduna (`view()`, `auditLogs()`) bakılarak yazıldı —
  DTO'lar eklenince tipler sözleşmeden üretilmeli. Denetim kaydındaki IP panel üzerinden gelen işlemlerde panel sunucusunun
  IP'si olabilir (bkz. K-070 API notu).

### K-073 — Panel: nöbetçi eczane elle düzeltme ekranı ✅
`/content/pharmacies` (CONTENT_EDITOR, ADMIN, SUPER_ADMIN; K-050 uçları).
- **Gün bazlı:** seçilen günde (İstanbul) başlayan nöbetler; önceki/sonraki gün/bugün bağlantıları adreste (`?date=`).
  Saatler "08.12 18:30 → 09.12 08:30" biçiminde; gece yarısını geçen nöbette bitiş günü yazılır.
- **Kaynak kaydı salt okunur:** kaynaktan gelen nöbet ve eczanede düzenle düğmesi yok (yalnızca eczane gizlenebilir).
  Elle nöbet formunda "aynı saatte başlayan nöbet kaynağınkini devralır" açıklaması. Elle girilen nöbet düzeltilir ya da
  onayla silinir; eczane gizleme onay ister.
- **Saat girişi Türkiye saatiyle** (gün + saat alanları) → API'ye açık ofsetli zaman (`+03:00`, K-031). Bitiş başlangıçtan
  sonra ve en çok 48 saat kuralı API'ye gitmeden de denetlenir (aynı kural, `SHIFT_INVALID`). Varsayılan saat yazılmaz:
  nöbet saatleri değişken, uydurma varsayılan yok (§0.2); bitiş günü varsayılanı ertesi gün.
- Elle eczane: ad + adres + en az bir telefon zorunlu (her satıra bir numara, yinelenen atılır); koordinat isteğe bağlı,
  virgüllü ondalık kabul.
- Kayıtlar API tarafında denetim kaydına yazılır (K-050); panel ayrıca bir şey tutmaz.

### K-074 — Panel: randevu masası (günlük liste, check-in, telefonla randevu) ✅
`/appointments` ve `/appointments/phone` (STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN; birim kapsamı API'de, K-026). K-031/K-032 uçları.
- **Birim seçimi kapsamla sınırlı:** liste `GET /admin/units`'ten (API kapsamlı döner); adresteki kapsam dışı birim yok sayılır,
  ilk kapsam içi birime düşülür. LIBRARY_STAFF API'de masa rolü olsa da menüde Randevular yok; kütüphane ekranı ayrı (dilim 7).
- **Check-in:** tek alan. Karekod okuyucu (USB/Bluetooth, klavye gibi yazar ve Enter gönderir) `KESTELIM:APPT:…` içeriğini
  yazar → `{ qrPayload }` olduğu gibi API'ye. Vatandaşın söylediği 6 karakterlik kod ise önce bugünün listesinde aranır (büyük/küçük
  harf, boşluk önemsiz) → `{ appointmentId, code }`; eşleşme yoksa API'ye hiç gitmez (yanlış yazım denetim kaydında başarısız deneme
  olmasın). Başarıda alan temizlenir, odak geri gelir (sıradaki kişi). Kamera ile okuma yok: panel `Permissions-Policy: camera=()`
  gönderiyor; gerekirse ayrı karar (tablet kamerası + `BarcodeDetector`).
- Check-in yalnızca bugünün listesinde (API: `CHECKIN_WRONG_DAY`); başka gün liste görünür, doğrulama alanı yerine açıklama.
- **"Gelmedi"** yalnızca başlangıç saati geçmiş ve bekleyen randevuda, onayla (art arda gelmeme kısıtı uyarısıyla). **Birim iptali**
  vatandaşa iletilecek neden ister. Her işlemden sonra liste API'den yeniden okunur; `APPOINTMENT_NOT_ACTIVE` gelirse de yenilenir.
- **Telefonla randevu (§9):** hizmet + gün (bugünden ileri) → vatandaşın uygulamada gördüğü genel slot ucu (`GET /services/{id}/slots`,
  İstanbul günü) → dolu/kapalı/geçmiş saatler devre dışı ve metinle işaretli; gerekli belgeler gösterilir (vatandaşa okunur).
  Her deneme için bir `Idempotency-Key` (çift tıklama / cevabı kaybolan istek tek randevu); slot doldu/kapandı ise yeni anahtar
  (farklı slot = farklı istek, `IDEMPOTENCY_KEY_REUSED` olmasın). Sonuçta kod büyük yazılır, vatandaşa okunur.
- **Henüz yok (dilim 5b):** birim/hizmet/haftalık şablon yönetimi, slot üretimi, kapanış (toplu iptal). Ekran okuyucu için durumlar
  rozet + metin; liste kart düzeninde (telefon genişliğinde de okunur).
- **API notu:** `GET /admin/units/{id}/appointments` ve `/admin/units/{id}/services` yanıt şemaları OpenAPI'de yok (K-072 notu gibi);
  tipler servis koduna bakılarak yazıldı.

### K-075 — Panel: randevu ayarları (birim, hizmet, haftalık plan, kapanış) ✅
`/appointments/manage` ve `/appointments/manage/services/{id}` (UNIT_MANAGER kendi birimlerinde, ADMIN, SUPER_ADMIN; API'nin
MANAGERS listesi). STAFF yalnızca günlük listeyi görür; ayarlar bağlantısı ona gösterilmez, sayfa "yetkiniz yok" der. K-031/K-032 uçları.
- **Birim** ekleme/düzenleme yalnızca ADMIN/SUPER_ADMIN (API `POST/PATCH /admin/units`); birim müdürü bilgileri salt okunur görür.
  Adres/telefon için "bilginin kaynağı" alanı (§0.2); birim pasifleştirilince uyarı. Boşaltılan isteğe bağlı alan API'ye gönderilmez
  (boş metinle silinmesin diye); bir alanı silmek şimdilik mümkün değil.
- **Hizmet:** ad, açıklama, gerekli belgeler (her satıra bir; madde işareti ve yinelenen atılır, en çok 30 × 200 karakter), süre,
  randevulu/randevusuz, etkin. **Kurallar** (K-031 dokuz anahtar): boş alan = varsayılan (soluk yazılı) ve gövdeye konmaz; böylece
  varsayılan belediyeyle teyit edilip değiştiğinde onu hiç ezmemiş hizmetlere de yansır. Sınırlar API'deki `LIMITS` ile aynı.
- **Haftalık plan editörü:** satırlar kart (telefon genişliğinde ve büyük yazıda kullanılabilir), saatler SS:DD, gün 0=Pazartesi.
  Kaydetmeden önce API kuralları denetlenir (bitiş > başlangıç, aralık ≤ süre, kişi 1–500, geçerlilik tarihleri); satır başına
  "N aralık/gün · son X dk boş kalır" önizlemesi; aynı gün + saat + geçerlilik çakışması **uyarı** (API ilk satırı kullanır, hata değil).
  Kaydet tüm planı değiştirir (`PUT`); açılmış saatler ve randevular kalır — bu metinle söylenir.
- **Saatleri aç:** `POST …/slots/generate` (gün sayısı boşsa hizmetin `bookAheadDays`'i); gece işi de aynısını yapar.
- **Kapanış:** kapsam (tüm birim / tek hizmet), gün + isteğe bağlı saat (boş başlangıç = günün başı, boş bitiş = bitiş gününün sonu;
  Türkiye saati, +03:00). Geri alınamaz olduğu için tam aralık bir kez daha gösterilip onay istenir; sonuçta kapanan aralık ve iptal
  edilen randevu sayısı yazılır.
- **API eksikleri (API ajanına):** kapanışları listeleyen/geri alan uç yok (`GET/DELETE /admin/slot-exceptions`), panelde geçmiş
  kapanış görünmüyor; tek hizmet için admin GET yok (birimin listesi süzülüyor); hizmet adı çakışması `UNIT_NAME_TAKEN` döndürüyor
  (panel "Bu ad zaten kullanılıyor" diyor); birim/hizmet yanıt şemaları OpenAPI'de yok (K-072 notu).


### K-093 — Mobil "Tüm cihazlardan çıkış" ✅
CLAUDE.md §5.3; K-063'teki eksik, API'de K-034 (`POST /api/v1/auth/logout-all`, `feat/logout-all-devices`) ile kapandı.
- Profil > Hesap bölümünde "Tüm cihazlardan çıkış yap" düğmesi, **onay penceresiyle** (CLAUDE.md §9: geri alınması zahmetli işlemlerde onay).
  Pencere hesabın silinmediğini ve diğer cihazlarda kapanmanın 15 dakikayı bulabileceğini söyler (erişim jetonu ömrü, K-034).
- Sunucu 204 dönerse bu cihazda **normal çıkışla aynı temizlik** yapılır (`AuthRepository.logout`: jetonlar + şikayet giden kutusu, K-064)
  ve giriş ekranında "Tüm cihazlardaki oturumlarınız kapatıldı" bilgisi gösterilir.
- Sunucu çağrısı başarısızsa **bu cihaz açık kalır** ve hata pencerede gösterilir: hiçbir şey iptal edilmediği hâlde kullanıcıyı
  "çıktım" sanısına düşürmemek için yerel çıkış yapılmaz; kullanıcı tekrar dener ya da normal "Çıkış yap"ı kullanır.
- Aynı dilimde: "Hesabımı sil" başarılı olunca da `AuthRepository.logout` çağrılır; önceden yalnızca jetonlar siliniyor, şikayet giden
  kutusu (kişisel veri içerebilir) cihazda kalıyordu.

### K-065 — Mobil konum: yalnızca istenince, tek seferlik 🟡
CLAUDE.md §10.1 (konum yalnızca onayla ve kullanım anında) uygulanışı:
- Konum yalnızca kullanıcı bir düğmeye bastığında (şimdilik şikayet formundaki "Konumumu ekle") **tek bir kez** alınır.
  İşletim sistemi izni de ilk bu anda sorulur; uygulama açılışında izin istenmez. Arka planda konum yok
  (Android'de `ACCESS_BACKGROUND_LOCATION` yok; iOS'ta yalnızca "Kullanırken", `NSLocationWhenInUseUsageDescription`).
- Android'de yaklaşık konum izni yeterlidir (kullanıcı "yaklaşık" seçerse de çalışır); hassas izin verilirse daha iyi konum kullanılır.
  `LocationManagerCompat.getCurrentLocation`, 15 sn zaman aşımı, olmazsa son bilinen konum. Google Play Services bağımlılığı yok.
- İzin reddedilir ya da konum alınamazsa form çalışmaya devam eder; adres/yer tarifi alanı yeterlidir. Kullanıcı konumu kaldırabilir.
- Konum + konu seçilince, girişli kullanıcıya yakındaki benzer açık bildirimler (`GET /complaints/similar`, K-043) gösterilir ve
  "Ben de yaşıyorum" denebilir. Bu sorgu başarısız olursa sessizce atlanır (form engellenmez).
- Açık rıza metni (bildirim/konum/fotoğraf) hukuki incelemeyle ayrı metin olarak eklenecek (docs/KVKK/aydinlatma-metni.md, `TODO`).

### K-068 — Şikayet fotoğrafları: cihazda küçültme + EXIF silme, izinsiz seçiciler 🟡
CLAUDE.md §6.4 (en fazla 5 fotoğraf, sıkıştırılmış) ve §10.2 (vatandaş fotoğraflarından GPS EXIF silinir) uygulanışı:
- **Seçiciler, izin istemeden:** Android'de sistem Fotoğraf Seçicisi (`PickVisualMedia`; depolama izni yok, API 24'e Google Play
  hizmetleriyle geri taşınmış) ve telefonun kamera uygulaması (`TakePicture` + `FileProvider`, yalnızca `cache/camera/`).
  Uygulama `CAMERA` izni **beyan etmez**, bu yüzden izin sorulmaz. iOS'ta `PHPicker` (fotoğraf arşivi izni gerekmez) ve kamera
  (`UIImagePickerController`, `NSCameraUsageDescription`; izin ilk "Fotoğraf çek"te sorulur, reddedilirse galeri ve fotoğrafsız gönderim açık).
- **Cihazda işleme:** uzun kenar en çok 1600 px, JPEG kalite 80 → 65 → 50 (hedef ~700 KB/fotoğraf); Android'de alt örnekleme ile
  çözülür (2 GB RAM cihazda 12 MP tam çözülmez), EXIF yönü piksellere işlenir. Yeniden kodlama metaveriyi taşımaz; ayrıca ortak
  kodda `JpegMetadata.strip` APP1–APP15 (EXIF/GPS, XMP, ICC) ve COM bölümlerini siler, JPEG olmayan/bozuk dosya eklenmez.
  Sunucu da ayrıca temizler (K-046) — iki katmanlı.
- **Gönderim:** fotoğraf varsa `POST /complaints` çok parçalı (alanlar + `photos`), yoksa JSON. Sunucu şikayeti alıp fotoğrafları
  kaydedemezse (`photoUploadFailed`) kullanıcıya takip numarasıyla birlikte "fotoğrafsız alındı" denir.
- **Offline kuyruk (K-064 ile):** metin güvenli depoda kalır; fotoğraflar Keystore/Keychain için büyük olduğundan uygulamaya özel,
  yedeğe girmeyen dizinde dosya olarak tutulur (Android `noBackupFilesDir`, iOS Application Support + `NSURLIsExcludedFromBackupKey`,
  Data Protection). Dosyalar metadatasız ve küçültülmüştür; gönderilince, vazgeçilince ve çıkışta silinir. Eksik dosya şikayeti
  engellemez. Kuyruk sınırı 10 bildirim × 5 fotoğraf (~35 MB üst sınır).
- Kamera çekiminin tam boy orijinali (GPS'li) işlendikten hemen sonra önbellekten silinir.
- iOS tarafı yalnızca derleme ile doğrulandı (Mac yok, K-022); gerçek cihazda kamera/PHPicker denemesi `TODO`.

### K-067 — Mobil kütüphane ekranı 🟡
CLAUDE.md §6.3.1, API K-033.
- **Kütüphane birimini bulma:** herkese açık API'de "hangi birimler kütüphane" ucu yok (`/units` bayrak taşımıyor, kurallar
  yalnızca panelde). Uygulama `/units` listesindeki her birim için bir kez `GET /library/units/{id}/occupancy` sorar
  (404 = kütüphane değil), sonucu 24 saat saklar. Yaklaşık 25 birimle bu günde en çok bir tur istektir.
  **API'ye istek:** `GET /api/v1/library/units` (id, ad, adres, açık saatler, en uzun blok) eklenince uygulama bunu kullanacak ve
  saat seçenekleri sunucu kurallarından gelecek.
- **Saat seçenekleri:** kurallar herkese açık olmadığından seçici K-033 varsayılanlarıyla kurulur (09:00–24:00, 30 dk adım,
  1/2/3 saat). Kurallara uymayan pencereyi sunucu reddeder; uygulama Türkçe açıklar (`LIBRARY_WINDOW_INVALID`, `LIBRARY_DAY_NOT_OPEN`,
  `LIBRARY_DAILY_LIMIT` …). Bugün için başlangıç İstanbul saatine göre bir sonraki yarım saattir.
- **Koltuk haritası:** `layoutX/layoutY` (0–1000) ile kare plan üzerinde 48dp düğmeler; her biri "Masa 12, boş/dolu/seçildi" diye
  okunur, dolu olan seçilemez ve "✕" işareti taşır (yalnızca renge dayanmaz). Konumu olmayan masa/odalar plan altında liste olarak.
- **"Bana en uygun masa":** varsayılan seçim; `resourceId` gönderilmez, isteğe bağlı "prizli" (`POWER`) özelliği istenir.
- Aynı seçim için tekrar denemede aynı `Idempotency-Key`; yer dolduysa plan yenilenir ve yeni anahtar üretilir.
- Rezervasyonlarım: kod + karekod (girişte okutulur, −5/+15 dk), başlamadan "iptal", başladıktan sonra "ayrıldım, masayı bırak".
- 12–17 yaş politikası (K-014/K-023) netleşene kadar hesap 18+ kuralı geçerli; ayrı bir kütüphane yaş kontrolü yok.

### K-069 — Mobil kütüphane girişi (check-in) ve ana sayfa doluluk kartı 🟡
- **Kim okutur:** API'de check-in yalnızca görevli/kapı tableti ucudur (`POST /admin/library/check-in`, `LIBRARY_STAFF`).
  Vatandaş uygulaması kendi kendine giriş yapmaz; rezervasyon kartında karekod + kısa kod gösterilir (K-067) ve görevli okutur.
  Vatandaşın kendi telefonuyla kapıdaki karekodu okutması (öz-giriş) istenirse API'de ayrı uç gerekir — şimdilik yok, uydurulmadı.
- **Telefonda zaman penceresi:** kartta "HH:MM itibarıyla okutabilirsiniz" → "Şimdi okutun, HH:MM'ye kadar" → "Süre geçti".
  Varsayılanlar sunucuyla aynı: başlangıçtan 5 dk önce açılır, 15 dk sonra kapanır (K-033). Birim kuralları farklıysa
  sunucu esastır; kurallar ucu yalnızca personele açık olduğu için telefon varsayılanı kullanır (API'ye herkese açık kural
  özeti eklenirse buradan okunmalı — orkestratöre iletilecek).
- **Canlı durum:** pencere açıkken ya da yeni kaçırılmışken ekran 30 sn'de bir "Rezervasyonlarım"ı yeniler; görevli okutunca
  kart "Giriş yapıldı, saat HH:MM" olur, sunucu serbest bırakınca kart kaybolur. Başka durumlarda yoklama yapılmaz.
- **Ana sayfa kartı (§6.3.1):** "Kütüphane şu an: 38 / 60 masa dolu" + doluluk çubuğu; kütüphane birimi yoksa ya da yanıt
  alınamazsa kart hiç gösterilmez (eski sayı "şu an" diye gösterilmez). 5 dakikada bir yenilenir. Karta dokununca kütüphane ekranı açılır.
- "Bugünkü etkinlik" kısmı kütüphane etkinlik API'si olmadığından yok (`TODO`, Faz 4 etkinlikler).

### K-066 — "Takvime ekle": sistemin kendi etkinlik ekranı ✅
CLAUDE.md §6.3 "Takvime ekle (.ics)". Uygulama .ics dosyası indirip açmak yerine randevu bilgileriyle doldurulmuş **sistem
etkinlik ekranını** açar; kullanıcı orada kaydeder:
- Android: `Intent.ACTION_INSERT` (`CalendarContract`) — takvim izni gerekmez; takvim uygulaması yoksa uyarı gösterilir.
- iOS: `EKEventEditViewController`, 2 saat önce alarm. iOS 17+ bu ekran için izin istemez; iOS 15–16'da yalnızca bu ekrandan
  önce erişim sorulur (`NSCalendarsUsageDescription`). Uygulama takvimdeki kayıtları okumaz.
- Etkinlik: "Randevu: {hizmet}", birim + adres, randevu kodu ve gerekli belgeler. Sunucudaki `GET /appointments/{id}/calendar.ics`
  ucu değişmedi (web/e-posta için kullanılabilir).
- Gerekçe: oturum gerektiren dosya indirme + paylaşım sayfası yerine tek dokunuş; ek izin ve dosya saklama yok.

### K-090 — Mobil "Verilerimi indir" (KVKK) 🟡
- Profil → Hesap → "Verilerimi indir": `GET /me/export` (sunucu denetim kaydı tutar) yanıtı okunur hale getirilip (girintili JSON,
  içerik değişmeden) `kestelim-verilerim-YYYY-MM-DD.json` adıyla **kullanıcının seçtiği yere** kaydedilir.
- Android: sistemin "farklı kaydet" ekranı (`ACTION_CREATE_DOCUMENT`); depolama izni yok, uygulama başka dosya görmez.
  iOS: Dosyalar'a dışa aktarma (`UIDocumentPickerViewController(forExportingURLs:asCopy:)`); geçici kopya hemen silinir.
  Paylaşım menüsü bilinçli olarak kullanılmadı: kişisel veri kullanıcı açıkça bir uygulama seçmeden başka uygulamaya gitmez.
- Dosya şifresizdir (kullanıcının kendi verisi, kendi seçtiği yerde); ekranda bu yüzden "telefonunuza kaydedebilirsiniz" denir.
- Dışa aktarma şikayetleri henüz içermiyorsa bu API tarafındadır (`account.service` `exportData`); mobil, sunucunun verdiğini olduğu gibi kaydeder.
- "Tüm cihazlardan çıkış" bu dalda yok: `POST /auth/logout-all` yalnızca `feat/logout-all-devices` dalında, main'de değil (K-063). Main'e girince bağlanacak.

### K-091 — Mobil anlık bildirim altyapısı (FCM/APNs istemcisi) 🟡
- **Yapılandırma depoda yok:** Android'de `google-services.json` ve Google Services eklentisi kullanılmaz; Firebase `FirebaseOptions`
  ile elle başlatılır. Değerler derleme özelliklerinden gelir: `kestelim.firebase.appId|apiKey|projectId|senderId`
  (`~/.gradle/gradle.properties`) ya da CI'da `KESTELIM_FIREBASE_APPID` vb. ortam değişkenleri. Hepsi boşsa push kapalıdır,
  uygulama ve derleme çalışır; Profil'de "Anlık bildirimler bu sürümde henüz etkin değil" yazar.
  `TODO(VERİ)`: Firebase projesi yayıncı hesabıyla (K-011) açılacak; Android uygulama kimliği ve iOS APNs anahtarı eklenecek.
- **İzin:** uygulama açılışında sorulmaz (§10.1). Profil → Bildirimler'de "Bildirimlere izin ver" düğmesi; Android 13+
  `POST_NOTIFICATIONS`, iOS `UNUserNotificationCenter` (uyarı/ses/rozet). Reddedilirse "Ayarları aç". Uygulamaya her dönüşte
  izin yeniden okunur (kullanıcı sistem ayarından değiştirmiş olabilir).
- **Sunucuya kayıt (`POST /devices`):** girişten sonra, jeton değişince (`onNewToken`), izin değişince ve haftada bir. Aynı
  (jeton, sürüm) tekrar gönderilmez. Bildirim izni kapalıysa jeton **gönderilmez** (`fcmToken: null`) — sunucu bu kuruluma push atmaz.
  Çıkışta "son gönderim" unutulur, sonraki kullanıcı kendi oturumuyla yeniden kaydolur.
- **KVKK:** `firebase_messaging_auto_init_enabled=false` (uygulama istemeden jeton üretilmez), Analytics yok.
- **Android gösterim:** "Genel bildirimler" kanalı (konu başına kanallar konu listesiyle gelecek); uygulama açıkken gelen mesaj
  da bildirim olarak gösterilir; dokununca uygulama açılır (derin bağlantı sonraki iş).
- **iOS:** yalnızca izin akışı hazır. FCM jetonu için Firebase iOS SDK (SPM) + APNs yetkisi (`aps-environment`) + Mac'te
  Xcode yapılandırması gerekir (K-022); o zamana kadar iOS kaynağı `NoPushTokenSource` (jeton yok). Yerel hatırlatmalar bu izinle çalışabilir.
- API'de push gönderen taraf (FCM adapter'ı, K-032) ayrı iştir; istemci yalnızca jetonu kaydeder.

### K-152 — Derin bağlantı ve bildirim yönlendirmesi 🟡
CLAUDE.md §6.3, §6.4 (her durum değişikliğinde push), §10.2; K-091. Dal `feat/mobile-deeplinks`.
- **Kaynaklar:** (1) bildirime dokunma: sunucunun `PushMessage.data` alanı (`{ type, id }`; şikayette `trackingNo`; kampanyada
  `link`/`linkId`, API `PUSH_LINK_TYPES`); (2) `kestelim://<tür>[/<kimlik>]` adresleri (ör. `kestelim://complaint/KST-2026-000123`,
  `kestelim://pharmacy`). Çözümleme ortak kodda (`core/deeplink/DeepLinks.kt`), platformlar yalnızca metni/veriyi iletir.
- **Eşleme:** randevu → randevu kartı, şikayet → bildirim ayrıntısı (takip no ile), etkinlik/kesinti/duyuru/anket/ilan/yer → ayrıntı;
  kütüphane etkinliği → kütüphane ekranı (ayrı ekran yok); kampanya → seçilen liste ya da ana sayfa. Kimlik eksik/bozuksa ilgili
  **liste** açılır; tanınmayan tür → uygulama yalnızca açılır (ana sayfa).
- **Güvenlik:** bağlantı **yalnızca ekran açar**, hiçbir işlem yapmaz (randevu almak/iptal, oy, ilan kapatma yok); ekran verisini
  kullanıcının kendi oturumuyla yükler, yetki sunucuda. Kimlikler `[A-Za-z0-9_-]{1,64}`, takip no `KST-YYYY-NNNNNN`: rota parçası
  eklenemez (`../`, `/`, kodlanmış karakterler reddedilir). Bildirim verisinde kişisel veri yoktur (API kuralı).
- **Geri tuşu:** ayrıntı, kendi listesinin/sekmesinin üstüne açılır; geri → liste → ana sayfa (kullanıcı oraya kendisi gitmiş gibi).
- **Soğuk açılış:** bağlantı `PendingDeepLink`'te bekler, gezinme grafiği kurulunca **bir kez** açılır ve silinir. Testi yazarken
  bulunan hata düzeltildi: grafik kurulmadan `navigate` çağrılıyor ve uygulama çöküyordu.
- **Android:** `kestelim` şeması için `VIEW/BROWSABLE` intent süzgeci, `singleTop` (açıkken yeni bildirim `onNewIntent`), ekran döndürmede
  aynı bağlantı tekrar açılmaz. Uygulama arka plandayken FCM verisi bildirime dokununca intent ek alanlarına konur; önplanda gelen
  mesajda `KestelimMessagingService` aynı veriyi ekler ve her bildirime ayrı istek kodu verir (yoksa eski bildirimler en yeninin
  verisini taşırdı). Doğrulanmış uygulama bağlantısı (https App Links / Universal Links) alan adı ve barındırma seçilince eklenir.
- **iOS:** Info.plist `CFBundleURLTypes` (`kestelim`), SwiftUI `.onOpenURL` → `IosDeepLinks.shared.openUrl`. Bildirime dokunma için
  `IosDeepLinks.openPush(data:)` hazır; iOS push (APNs/FCM) bağlandığında `UNUserNotificationCenterDelegate` bunu çağırmalı. Mac yok (K-022):
  iOS'ta yalnızca derleme denendi.
- Testler: `DeepLinksTest` (tüm API yükleri, kampanya bağlantıları, bozuk kimlikler, yabancı şema, bir kez alma),
  `DeepLinkNavigationTest` (gerçek gezinme grafiği + uygulama kabı, API 503: açılan rota, altındaki rota, kimlik; soğuk açılış).
- Elle denenecek (cihaz): `adb shell am start -W -a android.intent.action.VIEW -d "kestelim://complaint/KST-2026-000123" app.kestelim.debug`
  (paket adı derleme türüne göre); iOS simülatörde `xcrun simctl openurl booted kestelim://pharmacy`.

### K-094 — Mobil güvenlik sertleştirmesi (CLAUDE.md §10.2) 🟡
**Zaten vardı (denetlendi):** Android `allowBackup=false` + `fullBackupContent=false` + Android 12+ `data_extraction_rules` (bulut yedeği
ve cihaz aktarımı kapalı); `network_security_config` yalnızca HTTPS (debug kopyası yalnızca emülatör ana makinesine açık); jetonlar
Android Keystore anahtarıyla AES-GCM şifreli (`KeystoreCrypto`); iOS'ta Keychain `AfterFirstUnlockThisDeviceOnly` ve yeniden kurulumda
eski oturumun silinmesi (`SecureTokenStore.startFresh`); iOS ATS açık, tek istisna `NSAllowsLocalNetworking` (yalnızca yerel ağ/localhost
adreslerini kapsar, internetteki hiçbir alan adına düz HTTP izni vermez); release'te R8 küçültme + kaynak küçültme.
**Bu dilimde:**
- **Hassas ekranlar:** Giriş (OTP), Profil, Şikayet formu, Şikayet ayrıntısı. Bunlar ekrandayken Android `FLAG_SECURE` (ekran görüntüsü
  yok, son uygulamalar önizlemesi boş); iOS'ta uygulama değiştiriciye geçerken pencere düz bir örtüyle kapanır (iOS'ta ekran görüntüsü
  engellenemez, yalnızca önizleme gizlenir). Sayaçlı izleyici (`SensitiveScreenTracker`): geçiş sırasında iki ekran üst üste binse de
  koruma son hassas ekran kapanana kadar sürer.
- **Randevu QR/kodu bilerek hassas sayılmadı:** Vatandaşın (özellikle yaşlıların) QR'ın ekran görüntüsünü alıp internetsiz göstermesi
  meşru ve yaygın; kod tek başına kimlik vermez, personel doğrular. Belediye aksini isterse `AppointmentCodeCard`'a tek satır eklenir.
- **R8:** release APK imzasız derlendi; `@Serializable` sınıfların `$$serializer`'ları eşleme dosyasında korunuyor (56 sınıf). Gerçek
  cihazda release duman testi (giriş → eczane → randevu) mağaza hazırlığında yapılacak (cihaz/emülatör yok).
- **Play Integrity / App Attest:** yalnızca `AppIntegrity` arayüzü + `NoAppIntegrity` (hiçbir şey göndermez, girişi asla engellemez).
  `TODO(VERİ)`: Play Console'a bağlı Google Cloud proje numarası ve Apple Developer ekibi/App Attest yetkisi (mağaza hesapları, §19).
  API tarafında da `POST /auth/otp/request` jeton kabul etmiyor → **API eksiği:** sunucu doğrulaması + risk skoru (jeton yoksa
  reddetme değil, sıkı hız sınırı) ayrı iş.
- Kalan (Faz 5): sertifika sabitleme (döndürme planıyla), kök/jailbreak tespiti (uyarı düzeyinde), MobSF taraması.

### K-092 — Mobil "Büyük yazı" ve "Yaşlı modu" (§9) 🟡
- Profil → **Görünüm** bölümü girişsiz de görünür; seçimler yalnızca telefonda (anahtar-değer deposu) tutulur, sunucuya gitmez.
- **Büyük yazı:** sistem yazı ölçeği (Android yazı boyutu / iOS Dynamic Type) her zaman uygulanır; bu seçenek onu ×1,3 büyütür.
  Birleşik ölçek en çok %200 (CLAUDE.md §14 test üst sınırı); kullanıcının sistemde seçtiği daha büyük ölçek asla küçültülmez.
- **Yaşlı modu:** ana sayfa manzara galerisi ve küçük kutucuklar olmadan, en üstte dört tam genişlikte düğmeyle açılır
  (Randevu, Şikayet, Nöbetçi eczane, Pazar yeri; 88 dp yükseklik, başlık boyu yazı). Acil duyurular ve "Bugün" kartı yerinde kalır.
- Erişilebilirlik denetimi (TalkBack/VoiceOver, %200 ve en büyük Dynamic Type ile gerçek cihazda gezinti) Faz 4 kabulü için
  ayrıca yapılacak (`TODO`: cihaz/emülatör ve Mac gerekir, K-022); bu iş yalnızca ayarları ve düzeni getirir.
- Harita/POI ve etkinlikler ekranları API'de `/poi` ve `/events` ucu olmadığından yapılmadı (uydurma uç/veri yok); uçlar gelince eklenecek.

### K-095 — Mobil erişilebilirlik denetimi (CLAUDE.md §9, §14) 🟡
- **Otomatik denetim** (`composeApp/src/jvmTest/.../a11y`): ekran çizilir, anlam ağacındaki (semantics) **etkinleştirilebilen her düğüm**
  (tıklanır, açılıp kapanır, seçilir) için (1) okunacak bir metin / içerik açıklaması / durum açıklaması olmalı (TalkBack / VoiceOver
  boş "düğme" demesin), (2) yerleşim boyutu en az **48dp × 48dp** olmalı (iOS 44pt ister; 48 ikisini de karşılar). Compose'un
  `touchBoundsInRoot` değeri küçük hedefleri yer varsa 48dp'ye genişlettiği için yanıltıcıdır; gerçek yerleşim boyutu ölçülür.
  Aynı ekranlar **%100 ve %200 yazı boyutunda** denetlenir. Denetimin hata yakaladığı ayrı bir testle kanıtlanır (etiketsiz 24dp kutu).
- **Kapsam:** ortak bileşenler (düğmeler, hata ekranı, bilgi bandı, durum rozeti, 112 kutusu, geri düğmeli başlık), Ana Sayfa, Hizmetler,
  Giriş (OTP), Profil (girişli; 7 bildirim anahtarı), Şikayet formu, Şikayet ayrıntısı (1-5 yıldız tek tek okunur).
- **Bulunan ve düzeltilen:** Material3 1.13 `IconButton` anlam düğümü 40dp (dokunma alanı dış dolgu ile 48dp'ye tamamlanıyor ama
  TalkBack odak çerçevesi ve erişilebilirlik tarayıcıları 40dp görüyor). Geri düğmeleri (`ScreenScaffold`, Giriş) açıkça 48dp yapıldı.
- **Neden JVM (masaüstü) hedefi:** Android'de Compose UI testi ya emülatör ya Robolectric ister. Robolectric'in Android çalışma zamanı
  (`android-all-instrumented`, ~150 MB) Maven Central'dan bu ortamda sürekli 429 ile reddedildi; ayrıca bu bağımlılık her ajanın
  `testAndroidHostTest` koşusunu indirme kesintisine bağlardı. `runComposeUiTest` masaüstü JVM'de emülatörsüz koşar ve anlam ağacı
  ortak koddan (commonMain) geldiği için Android/iOS ile aynıdır. `jvm()` hedefi **yalnızca test içindir, dağıtılmaz**; tek `expect`
  (`platformDirectionsUri`) için OSM bağlantısı döner. Komut: `./gradlew :composeApp:jvmTest`.
- **Kontrast:** tema renkleri için WCAG AA testi zaten var (K-025, `ui/theme`); durumlar renk + ikon + metinle gösteriliyor (`StatusBadge`).
- **Kalan (elle, cihazda):** TalkBack ve VoiceOver ile gerçek cihazda gezinme, odak sırası, en büyük Dynamic Type (iOS), 2 GB RAM'li
  cihaz. Faz 4 kabulü bu elle denetimi de ister; cihaz/Mac yok (K-022). Yaşlı modu ve uygulama içi büyük yazı `feat/mobile-senior-mode`
  dalında (K-092); o dal birleşince aynı denetim oradaki ekranlara da eklenmeli.

### K-139 — Erişilebilirlik denetiminin genişletilmesi ve elle denetim listesi 🟡
CLAUDE.md §9, §13 (Faz 4 kabulü), §14; K-095'in devamı. Dal `feat/mobile-a11y-more`.
- **Otomatik denetim (K-095 kuralı: etiket + 48dp, %100 ve %200 yazı)** artık şu ekranları da kapsar (`InfoAndBookingA11yTest`):
  nöbetçi eczane ("Bana en yakın" düğmesiyle), semt pazarı, acil numaralar, muhtarlar, duyurular (liste + ayrıntı), etkinlikler
  (liste + girişli ayrıntıda hatırlatma seçenekleri), Randevu sekmesi, randevu almanın ilk adımı, kütüphane (girişli), Şikayetlerim.
  Faz 4 ekranları (harita/önemli yerler, çöp günleri, kesintiler, anketler, kayıp/bulunan) önceki dilimlerde eklenmişti; manzara
  galerisi ve fotoğraf görüntüleyici `feat/mobile-images` (K-137, `MediaA11yTest`). Bu dilimde denetim yeni hata bulmadı.
- Her test "en az N tıklanabilir öğe" der: boş/yükleniyor ekranını denetleyip geçmesin diye.
- Test sahteleri (`FakePharmacyRepository`, `FakeMarketRepository`, `FakeEventRepository`, `FakeLibraryRepository`) `private` →
  `internal`: JVM testleri commonTest'teki aynı sahteleri kullanır, ikinci kopya yazılmaz.
- **Elle denetim** (TalkBack, VoiceOver, en büyük Dynamic Type / yazı boyutu, 2 GB RAM, odak sırası) otomatikleştirilemez:
  `docs/ERISILEBILIRLIK-KONTROL.md` kontrol listesi + sonuç tablosu. Faz 4 kabulü bu listenin cihazda doldurulmasını ister (K-022: cihaz yok).
- Kalan otomatik kapsam: randevu almanın sonraki adımları (gün/saat/onay), randevu kartı, koltuk haritası etkileşimi, Randevularım ayrıntısı.

### K-076 — Panel: şikayet gelen kutusu ve kayıt ekranı ✅
`/complaints` ve `/complaints/{id}` (STAFF, UNIT_MANAGER kendi birimlerinde; ADMIN, SUPER_ADMIN tümü). K-041…K-048 uçları.
- **Gelen kutusu:** API sırası (SLA'sı en yakın önce), 25'lik sayfalar. Süzgeçler (durum, öncelik, kategori, mahalle, yalnızca süresi
  aşılanlar, takip no/başlık araması) adres çubuğunda; geçersiz değer atılır (bozuk bağlantı 400 değil, süzgeçsiz liste). Kategori ve
  mahalle listeleri genel uçlardan (`/complaint-categories`, `/neighborhoods`). Satır kart düzeninde (telefon genişliği, büyük yazı).
- **Durum rozetleri** ikon + metin; SLA "Süre N sa aşıldı" / son 24 saatte "N sa kaldı" (saat yukarı yuvarlanır, "0 sa" yok).
- **Moderasyon kuyruğu ve gizlenenler** sekmesi yalnızca müdür ve üstüne (API de 403 veriyor); STAFF işaretli kaydı hiç görmez.
- **Kayıt ekranı:** açıklama, birim, sorumlu, SLA ve yükseltme, adres + OpenStreetMap bağlantısı, memnuniyet, fotoğraflar (yalnızca
  tarama sonucu CLEAN olan gösterilir; kısa ömürlü imzalı bağlantı), tüm zaman çizelgesi — iç kayıtlar ayrı renk + "İç kayıt (vatandaş
  görmez)" yazısı. Vatandaş iletişim bilgisi KVKK uyarısıyla (açılış API'de `COMPLAINT_VIEWED` denetim kaydı).
- **İşlemler** rol ve duruma göre: durum değişikliği yalnızca API'nin izin verdiği geçişler (complaint-status.ts aynası); çözüldü/
  reddedildi için vatandaşa açıklama zorunlu (API'ye gitmeden denetlenir). Yanıt şablonları (birim + ortak, kategoriye göre) durum
  açıklamasına ve yanıta eklenebilir, düzenlenebilir. İç not. Atama: STAFF/müdür "Bana ata / Atamayı kaldır"; yönetici birim
  personelinden seçer (`GET /admin/staff` yalnızca yöneticiye açık). Birime taşıma, öncelik, moderasyon (onayla / açıklamalı gizle,
  onaylı), yinelenen kaydı birleştirme müdür ve üstüne. Birleştirmede hedef takip no ile aranır (`kst 2026 12` gibi yazım kabul),
  kendisi seçilemez, kapanış onay ister. Her işlemden sonra sayfa API'den yeniden okunur; `COMPLAINT_STATE_INVALID` gelirse de.
- Dilim 2b (vatandaş adına kayıt, fotoğraf, rapor, şablonlar): K-077.
- **API eksikleri (API ajanına):** birim müdürünün kendi biriminin personelini listeleyeceği uç yok (müdür başkasına atayamıyor;
  yalnızca kendine); zaman çizelgesinde personel adı yok (`actorId` var, ad çözümlenemiyor); inbox/detail yanıt şemaları OpenAPI'de yok.


### K-096 — Ana ekran widget'ı: bugünkü nöbetçi eczane + semt pazarı 🟡
CLAUDE.md §6.5 ("ana ekran widget'ı"), §6.6.
- **Veri:** ayrı uç yok; `GET /home` özeti (`HomeRepository.summary()`) kullanılır. O zaten çevrimdışı kopyaya düşer (K-060), widget da
  internetsiz son bilgiyi gösterir. Sonuç `TodayWidgetSnapshot` olarak (düz JSON) saklanır; hiçbir şey yüklenemezse son anlık görüntü.
- **Karar çizim anında verilir** (`TodayWidgetModel.of`): widget saatlerce sonra çizilebilir. Biten nöbet (bitiş anı hariç, 09:00'da düşer)
  gösterilmez; gece yarısından sonra nöbet sürer ama dünkü pazar "bugün" diye gösterilmez ("Pazar bilgisi yok"). "Takvim henüz eklenmedi"
  ile "Bugün pazar yok" ayrı kalır (K-051). Eczane verisi 24 saatten eskiyse ya da sunucu eski diyorsa sarı uyarı **metinle** yazılır.
  En çok 2 eczane (ana sayfayla aynı, §6.2). İptal edilen pazar "İPTAL" yazısıyla.
- **Metinler** ortak kaynaklarda (`widget_*`); platform widget'ı yalnızca çizer. Android: Jetpack Glance 1.1.1 (Apache-2.0),
  3 saatte bir güncellenir (`updatePeriodMillis`; veri günde birkaç kez değişir, §11), dokununca uygulama açılır.
- **iOS:** yalnızca ortak veri katmanı (anlık görüntü + karar + metin). WidgetKit eklentisi ayrı süreçtir; App Group gerekir →
  Apple Developer ekibi ister (`TODO(VERİ)`, K-022). Swift widget `widget.today.v1` anahtarındaki JSON'u okuyacak.
- Kalan: uygulama ana sayfayı yenileyince widget'ı da anında güncellemek (`updateAll`), gerçek cihazda görünüm denetimi (cihaz yok),
  "ara" düğmesi (birden çok eczane satırında hangi numara belirsiz; şimdilik dokununca uygulama).

### K-083 — Etkinlikler API'si 🟡
Faz 4, CLAUDE.md §6.7. Kod: `apps/api/src/events`. Uçlar: `docs/API.md` "Etkinlikler". Kütüphane etkinliğinden (K-037, kontenjanlı kayıt) ayrıdır: burada kayıt yok, yalnızca duyuru ve hatırlatma var.
- **Veri:** CONTENT_EDITOR resmî duyurudan girer; `source` zorunlu (§0.2). Örnek veri yüklenmez; liste boşsa boştur. Afiş yükleme sonraya bırakıldı (galeri doğrulama hattı, K-080 birleşince).
- **Yayın:** taslak → yayın tek yönlü. Yayındaki etkinlik geri alınamaz ve silinemez, yalnızca **iptal** edilir. İptal, bitene kadar listede iptal etiketiyle kalır (§9: hiçbir şey sessizce kaybolmaz). Taslak, iptal edilmiş ya da bitmiş etkinlik yumuşak silinir.
- **Süre:** bitişi boş etkinlik 3 saat sayılır (listede kalma ve "devam ediyor" durumu için). En uzun 31 gün. Yeni etkinlik en çok 1 gün geçmişte, en çok 2 yıl ilerde başlayabilir (yanlış yıl yazımı yakalanır).
- **Konum:** iki koordinat birlikte, kaba Bursa kutusu içinde (enlem 39,5–40,8; boylam 28,0–30,1). Bu kutu yer değiştirmiş koordinatları yakalar.
- **Hatırlatma:** vatandaş 1 saat, 3 saat ya da 1 gün önce seçer. Bildirimi kendisi istediği için isteğe bağlı `events` konusundan (K-029) bağımsız gönderilir (`topic: null`). 5 dakikada bir `UPDATE … RETURNING` ile tek seferlik sahiplenilir (K-028 kilidi). Saat ya da yer değişince gönderilmemiş hatırlatmalar yeni saate göre kurulur ve sahiplerine "saat/yer değişti" bildirimi gider. İptalde hatırlatmalar kapanır ve iptal bildirimi gider.
- **Hesap silme:** hatırlatmalar silinir. "Verilerimi indir"e eklenmesi K-049 (`feat/kvkk-complaints`) birleşince yapılacak (çakışmayı önlemek için).
- Önbellek: herkese açık uçlar `max-age=300`, vatandaş ve panel uçları `no-store`.

### K-084 — Harita ve önemli yerler (POI) 🟡
Faz 4, CLAUDE.md §6.7. Kod: `apps/api/src/poi`. Uçlar: `docs/API.md` "Harita ve önemli yerler".
- **Tek doğruluk kaynağı:** eczaneler ve pazar yerleri kendi tablolarından haritaya katılır (koordinatı olanlar). `pois` tablosuna kopyalanmaz, böylece eczane düzeltmesi haritada da hemen görünür.
- **Kaynak zorunlu (§0.2):** her kayıt `source` + `sourceCheckedOn` (gelecek olamaz) taşır. Adres, koordinat, telefon ya da çalışma saati değişirse yeni kontrol tarihi zorunludur (K-080'deki acil numara kuralı). Ad ve açıklama düzeltmesi tarih istemez.
- **Veri:** örnek yer yüklenmez. Hastane, ASM, okul, cami, park, kamu binası ve toplanma alanı listeleri resmî kaynaklardan (il sağlık/millî eğitim müdürlükleri, AFAD, belediye) panelden girilecek: `TODO(VERİ)`. Boşken `configured: false`.
- **Konum:** koordinat zorunlu (haritada gösterilecek), Bursa kutusu içinde. Veritabanında CHECK kısıtı da var. Kutu `common/geo.ts`'de, etkinliklerle ortak.
- **Silme:** kalıcıdır, çünkü POI'ye bağlı kayıt yok. Denetim satırı eski hâli saklar. Geçici gizleme `active: false`.
- Kategori listesi varsayımdır; belediyeyle netleşince genişletilebilir (`OTHER` var). Çalışma saati serbest metindir (yapılandırılmış saat gerekirse sonra).

### K-085 — Çöp toplama ve temizlik günleri 🟡
Faz 4, CLAUDE.md §6.7, §17 ("Mahallem"). Kod: `apps/api/src/waste`. Uçlar: `docs/API.md` "Çöp toplama ve temizlik günleri".
- **Model:** mahalle başına haftalık kural (tür + gün, `activeFrom`/`activeTo` ile mevsimlik) ve tek seferlik istisna (iptal ya da başka güne taşıma). Gün kuralı pazar takvimiyle aynı: 0 = Pazartesi. Aynı tür için çakışan mevsimlik kurallarda en son başlayan geçerlidir (K-051).
- **Saat serbest metin:** toplama çoğunlukla gece ve gün dönümünü aşarak yapılır; ekipler saati "20:00'den sonra çıkarın" diye verir. Yapılandırılmış saat sahte bir kesinlik verirdi. Sabah bildirimi gerekirse ayrıca eklenir.
- **İstisnalar:** mahalleye özgü istisna ilçe geneli istisnayı ezer; türe özgü olan "tüm türler"i ezer. İstisna yalnızca var olan toplamayı değiştirir, yeni gün uydurmaz. Taşınan toplama yeni gününde `MOVED_HERE` olarak da görünür. Taşıma en çok ±14 gün.
- **Kaynak zorunlu (§0.2):** kural `source` + `sourceCheckedOn` ister; gün, saat, tür, mahalle ya da geçerlilik değişirse yeni kontrol tarihi gerekir (K-084 ile aynı).
- **Veri:** örnek takvim yüklenmez. Gerçek takvim Temizlik İşleri Müdürlüğünden yazılı alınacak: `TODO(VERİ)`. Girilmemiş mahallede `configured: false`.

### K-086 — Kesinti bildirimleri 🟡
Faz 4, CLAUDE.md §6.7. Kod: `apps/api/src/outages`. Uçlar: `docs/API.md` "Kesinti bildirimleri".
- **Ayrı tablo:** duyurulardaki `OUTAGE` türü (K-051) kurumu, kurum telefonunu, etkilenen sokakları, gerçek başlangıç/bitişi ve "giderildi" bilgisini tutmuyor. Kesinti `outages` tablosundadır. Duyuru türü genel metinler için kalır; ana sayfa özetine kesinti eklenmesi ayrı bir iş.
- **Kaynak:** panelden girilir, `source` zorunlu (kurum duyurusu). Kurumların sitelerinden otomatik çekme izin + adapter gerektirir (§6.7); şimdilik yok: `TODO(VERİ)`.
- **Durum:** `PLANNED`, `ACTIVE`, `RESOLVED` (personel teyit etti), `ENDED` (tahmini bitiş geçti, teyit yok). `ENDED` "giderildi" diye gösterilmez. Liste: süren, 14 gün içinde başlayacak, son 24 saatte biten. Önbellek 60 sn (hızlı değişir).
- **Bildirim:** panel ister (`requestPush` ya da `/push`). Dakikada bir çalışan iş isteği `UPDATE … RETURNING` ile tek seferlik sahiplenir, etkilenen mahallelerdeki aktif vatandaşlara (mahalle boşsa tüm ilçeye) "Kesintiler" konusuyla (K-029, varsayılan kapalı, açık rıza) gönderir ve ulaşan cihaz sayısını yazar. Başarısız gönderim yeniden denenmez (çift uyarı olmasın), günlüğe yazılır. Acil kesinti de aynı konudadır; "Acil durum" konusu afet içindir. Toplu gönderim K-054 (BullMQ) birleşince kuyruğa taşınır.
- Giderilen ya da silinen kesintinin gönderilmemiş bildirim isteği düşer. Gönderilmiş bildirim geri alınamaz (`OUTAGE_PUSH_SENT`).
- Süre: en çok 30 gün. Yeni kayıt en çok 7 gün geçmişte, en çok 180 gün ileride başlar.

### K-087 — Anketler ve gizli oy 🟡
Faz 4, CLAUDE.md §6.7, §17 ("Anket → karar"). Kod: `apps/api/src/surveys`. Uçlar: `docs/API.md` "Anketler".
- **Tek oy:** giriş yapmış hesap başına bir oy (`survey_ballots` UNIQUE(survey, user)). Telefonla OTP girişi tekrar hesap açmayı zorlaştırır. Oy değiştirilemez.
- **Gizli oy (KVKK veri minimizasyonu):** `survey_ballots` yalnızca "oy verdi" bilgisini (ve o anki mahalleyi) tutar. Seçimler `survey_answers`'ta kullanıcıya da ballota da bağlanmadan saklanır; ikisi aynı işlemde yazılır. Kimin neyi seçtiği veritabanında bile çıkarılamaz. Bu yüzden "oyumu göster" yok, yalnızca "katıldım" var.
- **Hedefleme:** `neighborhoodIds` doluysa yalnızca profilinde o mahalleler seçili olanlar oy verir; mahalle seçmemiş olan 403 alır ve profilden seçmesi söylenir. Mahalle beyana dayalıdır (doğrulama yok). Bağlayıcı kararlar için yeterli değil; anketler danışma amaçlıdır.
- **Sonuçlar:** oylama sürerken vatandaşa gösterilmez (sürü etkisi olmasın). Kapanınca `resultsPublic` ise herkese açık. Personel her zaman görür. Mahalle katılımı yalnızca panelde ve 10 oyun altındaki gruplar "Diğer"de birleşir (az oyla kişi tahmini yapılamasın).
- **Değişiklik:** yayından sonra sorular, seçenekler, hedef ve başlangıç değişmez (verilmiş oyların anlamı değişmesin); başlık, açıklama, bitiş (ileri tarih) ve sonuç görünürlüğü değişebilir. Açık anket silinemez (önce kapatılır, §9). Her yazma denetimli.
- Hesap silinince "oy verdi" kaydı kalır (seçim içermez); kullanıcı kaydı K-034 kuralıyla anonimleşir.

### K-088 — Kayıp / bulunan ilanları 🟡
Faz 4, CLAUDE.md §6.7 (kayıp/bulunan ilan panosu, moderasyonlu), §10.2 (fotoğraf). Taban: `integration/2026-12`. Kod: `apps/api/src/lost-found`, ortak fotoğraf hattı `apps/api/src/community-media`. Uçlar: `docs/API.md` "Kayıp / bulunan".
- **Kim, ne:** giriş yapmış vatandaş `LOST` (kaybettim) ya da `FOUND` (buldum) ilanı verir: tür, kategori (evcil hayvan, belge, anahtar, telefon, cüzdan, çanta, mücevher, giysi, diğer), başlık (3–80), açıklama (10–1000), olay günü (Türkiye takvimi; ileri tarih yok, en çok 60 gün geriye), isteğe bağlı mahalle ve serbest yer tarifi (≤120; açık ev adresi yazılmaz, metinde uyarı). **Kesin konum (enlem/boylam) alınmaz** — veri minimizasyonu.
- **Moderasyon:** metin ön denetimi şikayetlerdekiyle aynı (`moderateText`: hakaret, cep telefonu, e-posta, IBAN, geçerli TC kimlik no). **Temizse hemen yayına girer** (kayıp eşya/hayvan ilanında hız önemli, ilan sonradan kaldırılabilir); işaretliyse `PENDING_REVIEW` kuyruğuna düşer ve yayında görünmez. Kuyruk panelde eskiden yeniye sıralı; `CONTENT_EDITOR`, `ADMIN`, `SUPER_ADMIN` onaylar, gerekçeyle reddeder (gerekçe ilan sahibine görünür) ya da yayındaki ilanı kaldırır. Her karar aynı işlemde denetim kaydı yazar.
- **İletişim:** telefon isteğe bağlı ve yalnızca cep numarası; **listede ve ayrıntıda hiç dönmez**, yalnızca giriş yapmış vatandaşa `GET /lost-found/{id}/contact` ile tek ilan için verilir (ilan yayında ve numara paylaşılmışsa). Ziyaretçi telefonu görmez (`hasContact` yalnızca "ulaşılabilir" bilgisi). Uygulama içi mesajlaşma yok (kötüye kullanım ve moderasyon yükü; ihtiyaç doğarsa ayrı karar).
- **Fotoğraf:** en çok 3 (JPEG/PNG/WebP, 8 MB), mevcut hat: bayt doğrulama + EXIF/GPS silme (`sanitizeImage`), özel S3 nesnesi + kısa ömürlü bağlantı, arka planda ClamAV + küçük resim (şikayetteki işin aynısı, `community_media` tablosu, iş `community-media-scan`). Enfekte/başarısız taranan fotoğraf hiç gösterilmez. Depolama kapalıysa ilan fotoğrafsız kaydedilir. İlan kapanınca, reddedilince ya da kaldırılınca fotoğraflar depodan **silinir**.
- **Yaşam döngüsü:** yayın 60 gün sürer (saatlik iş `lost-found-sweep` süresi dolanı `EXPIRED` kapatır). Sahibi `RESOLVED` (eşyaya kavuştum / sahibine ulaştı) ya da `WITHDRAWN` ile kapatır; telefon ve fotoğraflar silinir. `RESOLVED` ilanın bağlantısı açık kalır (paylaşılan bağlantı "bulundu" diye gösterir); diğerleri 404. Hesap başına en çok 5 açık ilan (`LOST_FOUND_LIMIT`). `Idempotency-Key` zorunlu: aynı anahtar aynı ilanı döndürür (200).
- **Yetki / IDOR:** başkasının ilanını kapatma ya da görme **404** (varlık sızdırılmaz); panel uçları yalnızca moderatör rollerinde (vatandaş jetonu 401, `STAFF` 403). `GET /lost-found`, `GET /lost-found/{id}` yetki envanterinde herkese açık listededir; diğerleri vatandaş/personel. Testler: `lost-found.int.spec.ts` (gerçek PostgreSQL).
- **KVKK:** "Verilerimi indir" `lostFoundPosts` döndürür (kendi ilanları, paylaştığı telefon dahil). Hesap silinince açık ilanlar hemen `WITHDRAWN` kapanır, telefon silinir (fotoğraflar saatlik işle silinir); 30 gün sonraki anonimleştirmede `userId`, telefon, `idempotency_key` temizlenir, başlık/açıklama/yer metni "[silindi]" olur (serbest metin kişi adı içerebilir); tür, kategori ve tarih istatistik için kalır.
- **Kalan:** yayında ilan için "bildir/şikayet et" ucu (şimdilik personel kaldırır), panel arayüzü, mobil ekranlar, eşleştirme önerisi ("bu bulunan ilan sizin kayıp ilanınıza benziyor"), push.

### K-089 — Hemşehri Objektifi fotoğraf yarışması 🟡
Faz 4, CLAUDE.md §7 (fotoğraf hakları, yarışma), §17. Taban: K-088 dalı (`feat/faz4-lost-found`; `community_media` tablosu oradan) → `feat/faz4-photo-contest`. Kod: `apps/api/src/photo-contest`. Uçlar: `docs/API.md` "Fotoğraf yarışması".
- **Aşamalar** (`phase`, saatten hesaplanır): `DRAFT` (gizli) → `UPCOMING` → `SUBMISSIONS` (gönderim) → `JUDGING` (personel inceler; oy yok) → `VOTING` → `COUNTING` (oy bitti, sıralama henüz kapalı) → `RESULTS` (personel açıkladı). Sıra kuralı veritabanında da denetlenir (CHECK: açılış < kapanış ≤ oylama başı < oylama sonu). Yayınlanmış yarışmada tarihler ve kota değişmez (insanlar buna göre plan yaptı); yalnızca başlık/açıklama düzenlenir. Silme yalnızca yayınlanmamış taslakta.
- **Gönderim ve haklar (§7):** giriş yapmış vatandaş, yarışma başına en çok `maxEntriesPerUser` (varsayılan 3; reddedilen/geri çekilen sayılmaz) fotoğraf gönderir. **Tek fotoğraf**, başlık, "fotoğrafçı" yazısı (takma ad olabilir), isteğe bağlı açıklama/yer. **`rightsConsent=true` zorunlu** ("fotoğraf bana ait, belediyenin yarışma kapsamında göstermesine izin veriyorum") ve onay zamanı kaydedilir; galeriye alınırsa lisans `CONTEST_CONSENT` olur. Fotoğraf şikayetlerdekiyle aynı hattan geçer (bayt doğrulama, EXIF/GPS silme, ClamAV, küçük resim). Fotoğraf kaydedilemezse gönderi geri alınır (hak yanmaz). `Idempotency-Key` zorunlu.
- **Moderasyon:** her gönderi önce incelenir (`PENDING_REVIEW`; kuyruk eskiden yeniye); onaylanmayan kimseye görünmez. Personel onaylar ya da gerekçeyle reddeder (gerekçe sahibine görünür); onaylı gönderiyi de geri çekebilir — o gönderinin **oyları silinir** (oy verenler yeniden oy verebilir). Oylama bittikten sonra inceleme/geri çekme yoktur (sonuç oylamadan sonra oynamasın). Kendi gönderisini sahibi oylama başlayana kadar geri çekebilir (fotoğraf silinir); sonrasında yalnızca hesap silme ile.
- **Oylama:** yalnızca `VOTING`'de, yarışma başına **hesap başına bir oy**, değiştirilemez (UNIQUE(yarışma, hesap); eşzamanlı üç istekte tek 201). Kendi fotoğrafına oy verilemez (403). Telefonla OTP girişi sahte hesabı pahalılaştırır; başka kimlik doğrulaması yok (e-Devlet girişi gelirse güçlendirilir). Oylama galerisi onaylı fotoğrafları **yarışmaya özgü sabit karışık sırayla** gösterir (gönderim sırası ilk gönderenlere avantaj sağlamasın) ve **oy sayısı göstermez** (sürü etkisi).
- **Sonuç:** personel her zaman anlık sayıları görür; halk yalnızca personel `publish-results` dediğinde (oylama bittikten sonra) sıralamayı ve oy sayılarını görür. **Eşit oy = aynı sıra** ("1, 2, 2, 4"): kimse bir gün geç gönderdi diye geride kalmaz; birden çok kazanan çıkabilir, ödül kararı belediyenindir. Sıralama canlı hesaplanır (sonradan geri çekilen gönderi düşer).
- **KVKK:** "Verilerimi indir" `photoContestEntries` ve `photoContestVotes` içerir. Hesap silinince gönderiler hemen `WITHDRAWN` olur, onlara verilen oylar silinir, fotoğraflar saatlik işle depodan silinir; kişinin kendi oyları sayı olarak kalır. 30 gün sonraki anonimleştirmede gönderi başlığı/fotoğrafçı yazısı "[silindi]", açıklama/yer boşaltılır, oy `userId`'si null olur.
- **Kalan:** ~~kazananı tek adımla galeriye alma~~ (K-127), "ayın fotoğrafı" seçimi, ödül/jüri oylaması, push duyurusu, panel ve mobil ekranlar, yarışma şartnamesi metni (belediye/hukuk).

### K-120 — Hemşehri / esnaf rehberi 🟡
Faz 4, CLAUDE.md §6.7 ("Hemşehri Rehberi / Esnaf Rehberi"), §16.7 (reklam alanı fikri). Taban: K-089 dalı → `feat/faz4-business-directory`. Kod: `apps/api/src/directory`. Uçlar: `docs/API.md` "Esnaf rehberi".
- **Yalnızca belediye girer:** işletmeleri `CONTENT_EDITOR`/`ADMIN`/`SUPER_ADMIN` panelden ekler; esnaf kendi kaydını yapamaz (yanlış/sahte işletme ve kimlik sorunu yok, moderasyon kuyruğu gerekmez). Kayıt isteği (esnaf başvurusu formu) Faz 5/belediye süreciyle ayrı karar.
- **Uydurma veri yok (§0.2):** her işletmede **`sourceNote`** (bilginin ve yayın izninin kaynağı: işletme sahibinin onayı, kamu kaydı, oda listesi …) ve **`sourceCheckedOn`** (en son doğrulandığı gün, ileri tarih olamaz) zorunlu; uygulama "… tarihinde kontrol edildi" gösterir. `sourceNote` herkese açık yanıtta **yoktur**. Ad, adres, telefon, çalışma saati ya da web adresi değişirse yeni ve eskisinden geri olmayan `sourceCheckedOn` zorunlu (muhtar bilgisindeki K-080 kuralıyla aynı). Gerçek işletme listesi `TODO(VERİ)` — belediye/Esnaf Odası'ndan yazılı ve işletme onaylı alınacak; seed'e yalnızca `[ÖRNEK]`.
- **Alanlar:** kategori (ad tekil, simge anahtarı, sıra, aktif), işletme: ad (2–100), açıklama (≤500), adres (5–200), isteğe bağlı mahalle ve koordinat (ikisi birlikte, Bursa kutusu içinde), telefon (sabit/cep → `+90…`, ya da 444'lü kısa numara), web (http/https), çalışma saati serbest metin (≤200). Fotoğraf/logo yok (hak ve moderasyon yükü; ihtiyaç doğarsa K-089 medya hattıyla eklenir).
- **Görünürlük:** herkese açık (misafir dahil): aktif kategorideki aktif, silinmemiş işletmeler; ada göre sıralı, kategori/mahalle süzgeci, ad araması (≥2 harf), sayfalama (≤100). Kategori pasife alınırsa işletmeleri de gizlenir. Kategori yalnızca içinde işletme yoksa silinir (409). İşletme silme **yumuşak silme**: sahibi kaldırılmasını isterse hemen düşer; denetim kaydı kimin kaldırdığını tutar.
- **Reklam / sponsor:** bu sürümde **yok** — sıralama ve görünürlük ücretle değişmez. Sponsorlu yerleşim istenirse ayrı karar (belediye politikası, "Reklam" etiketi zorunlu, kamu ihale mevzuatı §16.5) gerekir.
- **KVKK:** şahıs işletmelerinin adı/telefonu kişisel veri olabilir; veri sorumlusu belediye (§10.1). Yayın izni `sourceNote`'ta kayıtlı olmalı; kaldırma talebi panelden silme ile karşılanır. Vatandaş verisi tutulmaz, dışa aktarma/anonimleştirmeyi etkilemez.
- Denetim: `DIRECTORY_CATEGORY_*`, `BUSINESS_CREATED|UPDATED|DELETED` aynı işlemde yazılır. Yetki testi `directory.int.spec.ts`; herkese açık üç GET yetki envanterinde.
- **Kalan:** panel arayüzü, mobil rehber ekranı, toplu içe aktarma (CSV; kaynak sütunlarıyla), harita katmanı (POI ucuna "esnaf" katmanı, K-084), işletme başvuru akışı.

### K-121 — Vefat ilanları: altyapı ve onay bayrağı (varsayılan KAPALI) 🟡
Faz 4, CLAUDE.md §6.7 ("aile izniyle, belediye onayıyla; hassas içerik → moderasyon şart"), §13 Faz 4. Taban: K-120 dalı → `feat/faz4-obituaries`. Kod: `apps/api/src/obituaries`. Uçlar: `docs/API.md` "Vefat ilanları".
- **Varsayılan kapalı:** özellik `feature_flags` tablosunda `obituaries` anahtarıdır; satır yoksa ya da `enabled=false` ise herkese açık liste `{ enabled: false, items: [] }` döner, ayrıntı 404 olur (uygulama menüyü gizler; `GET /app-config` bayrağı zaten istemciye taşır). **Açmak yalnızca `ADMIN`/`SUPER_ADMIN`** ile ve **belediyenin yazılı onayının sayı/tarihi (`approvalNote`) girilerek** mümkündür; açma/kapama denetim kaydı yazar (`OBITUARIES_ENABLED|DISABLED`). Kapatmak tüm ilanları anında (CDN en çok 30 sn) yayından kaldırır. **Belediye yazılı onayı olmadan açılmaz** (bu bir iş/itibar kararıdır, kullanıcıya/belediyeye aittir).
- **Kim girer:** yalnızca personel (`CONTENT_EDITOR`, `ADMIN`, `SUPER_ADMIN`); vatandaş ilan veremez. Ailenin yazılı talebi her taslakta zorunlu: `familyConsentNote` (başvuru/tutanak no) + `familyConsentOn` (bugünden ileri olamaz). Bu bilgi herkese açık yanıtta yoktur. Taslaklar özellik kapalıyken de hazırlanabilir (yayın hazırlığı).
- **Dört göz:** ilanı **hazırlayan yayınlayamaz** (403 `OBITUARY_SELF_PUBLISH`); yayınlamak `ADMIN`/`SUPER_ADMIN` işidir ve özellik açık olmalıdır (409 `OBITUARY_DISABLED`). Yayındaki ilan değiştirilemez (409 `OBITUARY_NOT_DRAFT`): hata varsa geri çekilir, yenisi hazırlanır. Taslak silinebilir; yayınlanmış/geri çekilmiş silinmez (denetim izi).
- **İçerik sınırı (veri minimizasyonu):** ad, isteğe bağlı doğum yılı, mahalle, ailenin seçtiği kısa metin (≤300), cenaze zamanı/yeri, defin yeri, taziye yeri. **Telefon, e-posta, IBAN, TC no ve hakaret serbest metinde reddedilir** (şikayet metin denetimi, 400 `details.fields`); fotoğraf, ölüm nedeni, yakın listesi yok; taziye için ev adresi yerine genel yer (kültür merkezi vb.) önerilir.
- **Süre:** ilan cenazeden 3 gün sonra, cenaze zamanı yoksa 7 gün sonra, en çok yayından 14 gün sonra, en az 1 gün kalır; süresi dolan listelenmez, ayrıntısı 404 (okuma anında denetlenir, iş gerekmez). Aile ya da personel `withdraw` ile hemen geri çeker (gerekçe denetim kaydında; ikinci kişi gerekmez — geri çekme hızlı olmalı).
- **Push yok:** vefat ilanı için bildirim gönderilmez (kullanıcı açar-bakar); hedefli duyuru ihtiyacı doğarsa belediye kararı.
- **Saklama / KVKK:** ölmüş kişi KVKK kapsamında kişisel veri değildir ama aile bilgileri (taziye yeri, başvuru notu) hassastır. Süresi dolmuş/geri çekilmiş kayıtların ne kadar süre arşivde kalacağı belediye ile netleşecek (**Açık Soru**); şimdilik silinmez, herkese açık sorgulardan çıkar. Vatandaş verisi tutulmadığı için dışa aktarma/anonimleştirmeyi etkilemez.
- **Kalan:** panel arayüzü (taslak formu, ikinci kişi onayı), mobil ekran, belediyenin ilan şablonu/üslup metni, saklama süresi kararı, belediye yazılı onayı.

### K-122 — Panel için eksik uçlar ve OTP uygulama bütünlük jetonu 🟡
Dal `feat/api-panel-gaps` (K-121 dalı üstünde). Uçlar: `docs/API.md` "Panel boşlukları".
- **Birim ekibi:** `GET /admin/staff?unitId=` artık `UNIT_MANAGER`'a da açık, ama yalnızca **kendi birimi** ve **dar şekille** (`id, fullName, role, status`; e-posta, 2FA, kilit, diğer birimler yok). `unitId` zorunlu (400); başka birim 404 (IDOR politikası, varlık sızdırılmaz). Yalnızca birim rolleri listelenir (`STAFF`, `UNIT_MANAGER`, `LIBRARY_STAFF`), silinmişler hariç. `ADMIN`/`SUPER_ADMIN` eski tam şekli alır, `unitId` süzgeç olur. Hesap ayrıntısı/oluşturma/değiştirme yönetici işi kalır.
- **Şikayet zaman çizelgesi:** personel görünümünde her olaya `actorKind` (`STAFF|CITIZEN|SYSTEM`) ve `actorName` (yalnızca panel hesapları için ad; vatandaş adı burada yok, o `citizen` alanında) eklendi. Vatandaşın kendi zaman çizelgesi değişmedi (personel adı görünmez).
- **Uygulama bütünlük jetonu (mobil K-094):** `POST /auth/otp/request` isteğe bağlı `integrityToken` (≤16 KB) + `integrityPlatform` (`ANDROID|IOS`) kabul eder; nonce = E.164 telefonun SHA-256 (hex) özeti (jeton başka numara için yeniden kullanılamaz). `AppIntegrityVerifier` arayüzü arkasında doğrulanır; Google/Apple bağdaştırıcıları **yazılmadı** (Play Console/Apple hesapları gerekir, K-009), gönderilen `NoopAppIntegrityVerifier` hiçbir şeyi doğrulayamaz. `APP_INTEGRITY_MODE`: `off` (varsayılan, jeton yok sayılır), `monitor` (doğrula + logla, asla engelleme; telefon/jeton loglanmaz), `enforce` (yalnızca `VALID`, aksi 403 `APP_INTEGRITY_FAILED`; gerçek doğrulayıcı yoksa **uygulama başlamaz**, böylece eksik adaptör herkesi kilitleyemez). Doğrulama SMS'ten ve hız sınırı sayaçlarından önce yapılır.
- **Düzeltme (K-088/K-089):** `community-media-scan` işi fabrika sağlayıcı olarak kaydedilmişti; yaşam döngüsü kancası güvenilir olmasın diye sınıf sağlayıcıya çevrildi ve üç işin (tarama, kayıp/bulunan, yarışma) kayıtlı olduğu test edildi. Bu düzeltme yalnızca bu dalda; K-088 dalı tek başına birleşirse tarama işi o dalda kayıt olmayabilir — dalları sırayla birleştirin.
- **Kalan:** gerçek Play Integrity / App Attest bağdaştırıcıları ve sunucu tarafı nonce yenileme; panel arayüzünde birim ekibi ekranı.

### K-077 — Panel: şikayet araçları (vatandaş adına kayıt, fotoğraf, rapor, şablon) ✅
`/complaints/new`, `/complaints/reports` (STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN), `/complaints/templates` (müdür ve üstü). K-044…K-048 uçları.
- **Vatandaş adına kayıt (§9):** kanal (telefon / yüz yüze), tür, kategori, başlık (5–120), açıklama (10–2000), mahalle, adres; geri
  dönüş için ad **ya da** telefon zorunlu (sabit hat da kabul: yalnızca geri arama için). Başka kurumun konusu olan kategori seçilince
  form yerine kurum + numara gösterilir, gönderilmez. Her deneme bir `Idempotency-Key`; çift tıklama tek kayıt. Yalnızca yanıtı
  kaybolan istek (ağ hatası) aynı anahtarla tekrarlanır, API'nin reddettiği istekten sonra yeni anahtar. Sonuçta takip no büyük yazılır.
- **Personel fotoğrafı:** çözüm öncesi/sonrası, bir seferde 1–5 görsel (JPEG/PNG/WebP/HEIC), her biri ≤ 8 MB — API sınırlarıyla aynı,
  yüklemeden önce denetlenir. Çok parçalı istek `/bff/api` köprüsünden olduğu gibi geçer (`bffUpload`, CSRF başlığıyla).
  Vatandaşa görünür olduğu ve EXIF'in sunucuda silindiği metinle söylenir. Reddedilen kayıtta ve birleştirilmiş kayıtta yükleme yok.
- **Rapor:** varsayılan son 30 gün; bitiş bugünden ileri olamaz, aralık en çok 366 gün, ters aralık düzeltilir. Özet kutuları (toplam,
  çözülen, süresinde çözülen %, süresi aşılmış açık, ortalama/ortanca çözüm süresi "2 gün 5 sa", memnuniyet) + durum/konu/birim/mahalle
  tabloları + puan dağılımı. Grafik yok: tablo ekran okuyucuyla okunur, yazdırılır. CSV bağlantısı aynı aralıkla `/bff/api` üstünden
  indirir (API'de `COMPLAINT_EXPORTED` denetim kaydı; metin ve kişisel veri yok).
- **Yanıt şablonları:** birim müdürü kendi birimlerine ekler/düzenler/arşivler (arşiv onaylı); ortak şablonlar (birim yok) yalnızca
  yöneticiye düzenlenebilir, müdüre salt okunur. Birim oluşturulduktan sonra değiştirilemez (API PATCH'te yok).
- **Bilinen sınır:** çok parçalı yükleme panel sunucusu üzerinden geçer; 5 × 8 MB tek istekte 40 MB'a varabilir — ters vekil/Next
  gövde sınırı üretimde buna göre ayarlanmalı (RUNBOOK'a eklenecek, `TODO`).

### K-078 — Panel: kütüphane görevlisi ekranları ✅
`/library`, `/library/resources`, `/library/rules` (LIBRARY_STAFF kendi kütüphanelerinde, ADMIN, SUPER_ADMIN). K-033 uçları.
- **Günün listesi:** anlık doluluk ("Şu an dolu masa: X / Y", genel doluluk ucundan), durum özeti (bekleniyor / içeride / bitti /
  gelmedi-serbest bırakıldı / iptal), rezervasyon kartları (saat, masa, bölge, ad, kod, giriş saati). Başka gün seçilebilir; giriş
  doğrulaması yalnızca bugün.
- **Kapıda giriş:** API yalnızca karekodla (`KESTELIM:LIB:1:…`) giriş alıyor. Okuyucunun yazdığı karekod olduğu gibi gider; ziyaretçinin
  söylediği 6 karakterlik kod bugünün bekleyen listesinde eşlenip karekod içeriğine çevrilir (yanlış yazım API'ye gitmez). Belediye
  randevusu karekodu (`KESTELIM:APPT:`) ayrıca uyarılır. Zaman penceresi (−5/+15 dk) API'de; panel metni açıklar.
- **Salon ve masalar:** tek kayıt ya da numaralı seri ("Masa" 1–20; basamak sayısı değişiyorsa 01…20, sıralama doğru olsun; en çok
  200). Tür, bölge, kat, kapasite, özellikler (priz, pencere kenarı, sessiz, bilgisayar, engelli erişimi — anahtarlar İngilizce büyük
  harf, metinler i18n). Silme yok: pasife alma onaylı; alınmış rezervasyonlar sürer.
- **Kurallar:** açılış/kapanış (24:00 kabul), saat adımı 15/30/60, sekiz sayısal kural API aralıklarıyla, tek seferlik süre ≥ adım,
  sınav dönemleri (tarih + isteğe bağlı farklı süreler, en çok 20). Hepsi API'ye gitmeden denetlenir, tümü birlikte kaydedilir.
- LIBRARY_STAFF menüsünde Randevular yok (K-074); kütüphane etkinlik kontenjanı (`feat/library-events`, K-037) main'de olmadığı için
  bu dilimde yok; içe aktarma (CSV/Excel) mevcut sistemin sağlayıcısı belli olunca (Açık Sorular).


### K-097 — Mobil etkinlikler ekranı 🟡
CLAUDE.md §6.7; API K-083 (`feat/faz4-events`, bu dal onun üstünde).
- Hizmetler > **Etkinlikler**: yaklaşan ve süren etkinlikler, başlangıca göre. `GET /events?limit=50` (API üst sınırı) tek istek, sayfalama
  yok (ilçede aynı anda 50'den çok yaklaşan etkinlik beklenmiyor). Liste çevrimdışı için saklanır; ayrıntı ağ yoksa bu kopyadan gelir.
- **Durum telefonda hesaplanır** (Yaklaşan / Şu an sürüyor / Sona erdi), saklanan kopya zamanla bayatlamasın; bitiş yoksa API gibi
  3 saat varsayılır, bitiş anı hariç. **İptal** yalnızca sunucudan gelir, nedeniyle kırmızı bant. Sona erenler listeden düşer.
- Ayrıntı: zaman, mekân/adres/mahalle, düzenleyen, ücretsiz/ücret notu, açıklama; "Yol tarifi" (konum varsa), "Ara" (telefon varsa),
  "Etkinlik sayfasını aç" (bağlantı varsa).
- **Hatırlat:** giriş ister (misafire giriş düğmesi). Yalnızca hâlâ gelecekte kalan seçenekler gösterilir (başlamaya 2 saat kala yalnız
  "1 saat önce"); iptal/başlamış etkinlikte kurulamaz. Hata olursa önceki seçim kalır ve hata yazılır. Bildirim sunucudan push olarak
  gelir → cihaz jetonu kaydı `feat/mobile-push` (K-091) dalında; o dal birleşmeden hatırlatma kurulur ama telefona ulaşmaz.
- Kalan: kategori süzgeci, "Takvime ekle" (.ics; `feat/mobile-add-to-calendar` birleşince aynı yol), mahalle süzmesi ("Mahallem").

### K-098 — Mağaza hazırlığı: sürüm ve imzalama 🟡
CLAUDE.md §12, §14. Ayrıntı: `docs/MAGAZA.md`, `docs/RELEASE_CHECKLIST.md`.
- **Sürüm tek dosyada:** `apps/mobile/version.properties` (`versionName` semver, `versionCode` her yüklemede +1). Android bunu okur;
  iOS `project.yml`'de aynı değeri taşır (XcodeGen dosya okuyamaz), `./gradlew verifyAppVersion` eşitliği denetler.
- **İmzasız** release APK ve AAB yerelde derlendi (R8 açık). İmzalama ayarı derlemeye **eklenmedi**: imza anahtarına dokunmak ajanlara
  yasak (§0.10) ve bu yönde bir derleme değişikliği izin denetiminde reddedildi. Öneri: Play App Signing + kullanıcının kendi yükleme
  anahtarı; derlemeye bağlanması kullanıcı onaylı ayrı PR.
- Mağaza metinleri, Veri güvenliği / App Privacy taslakları koddaki gerçek veri akışına göre yazıldı (analitik yok, konum yalnızca şikayette,
  fotoğrafta EXIF silinir). Crashlytics eklenince form güncellenmeli.

### K-153 — Mobil performans: ölçüm yöntemi ve hedefler 🟡
CLAUDE.md §9, §11, §14. Dal `feat/mobile-perf-notes`.
- `apps/mobile/scripts/measure-startup.sh`: yalnızca `adb`; N kez soğuk açılış (`am start -W`, `TotalTime`), ilk tur hariç ortanca/min/maks,
  açılıştan sonra toplam PSS ve kurulu APK boyutu. Varsayılan paket `app.kestelim.debug`; release'e yakın sayı için `installStaging`.
- `docs/PERFORMANS.md`: önerilen hedefler (2 GB RAM'li eski Android'de soğuk açılış ≤ 2,5 sn, PSS ≤ 150 MB…), iOS için Instruments yolu,
  koddan görülen riskler (onCreate'te tüm kabın kurulması ve Keystore, temel profil yok, `reportFullyDrawn` yok, ayar deposunda JSON önbellek)
  ve sonuç tablosu. **Hiçbir sayı ölçülmedi** (cihaz/emülatör yok); iyileştirmeler ölçümden sonra, ayrı kararla.
- Temel profil (`androidx.profileinstaller` + Macrobenchmark) yeni bağımlılık ve cihaz gerektirdiği için eklenmedi; ölçüm yavaşsa ilk adım.

### K-130 — Mobil harita ve önemli yerler 🟡
CLAUDE.md §6.7, §9, §10.1; API K-084 (`feat/faz4-poi`). Dal `feat/mobile-poi`.
- Hizmetler > **Harita ve önemli yerler**: `GET /poi` tek istek, tüm katmanlar (önemli yerler + koordinatlı eczane ve pazar yerleri).
  **Kategori süzgeci telefonda** yapılır: böylece saklanan tek kopya her süzgeçte çevrimdışı çalışır ve CDN önbelleği tek adrestir.
  Yalnızca kaydı olan kategoriler gösterilir; sunucuya sonradan eklenen bilinmeyen tür "Diğer"e düşer, liste bozulmaz.
- **Önce liste, harita uygulaması sonra:** etkileşimli karo harita (MapLibre) bu dilimde eklenmedi. Liste TalkBack/VoiceOver ve %200 yazıyla
  okunabilir; her yerde "Yol tarifi" telefonun harita uygulamasını (Android `geo:` seçici, iOS Apple Haritalar) açar ve noktayı orada gösterir.
  MapLibre bağımlılığı (iki platform, karo sunucusu, OSM atıf şartı) ayrı karar: K-138 (şimdilik eklenmedi).
- **Bana en yakın:** konum yalnızca düğmeye basılınca, **bir kez** alınır (K-065), mesafe telefonda haversine ile hesaplanır ve gönderilmez;
  "kuş uçuşu" diye yazılır. İzin reddi / konum kapalı: bilgi bandı, liste alfabetik/tür sırasıyla çalışmaya devam eder. Konumsuz sıra:
  kategori (sağlık ve güvenlik önce) sonra ad.
- Ayrıntı: `kind = POI` ise `GET /poi/{id}` (güncel), eczane/pazar yerleri o uca bilinmediği için listedeki kayıttan; ağ yoksa liste kopyası.
  Kaynak kontrol tarihi ("Bilgi son kontrol") ve "gitmeden önce telefonla doğrulayın" notu gösterilir.
- Sunucu `configured: false` dönerse (önemli yer girilmemiş, `TODO(VERİ)`) bilgi bandı: yalnızca eczane ve pazar yerleri görünür.

### K-138 — Mobil etkileşimli harita (MapLibre): şimdilik eklenmedi 🟡
CLAUDE.md §3.1 (MapLibre tercih), §6.5, §6.7, §9, §10.1, §12; K-130, K-136. Dal `feat/mobile-map-decision`.
**Karar:** POI ve nöbetçi eczane ekranları **liste görünümünde kalır**; "Yol tarifi" telefonun harita uygulamasını açar (Android `geo:`
seçici → Google/Yandex Haritalar, iOS Apple Haritalar), nokta orada haritada görünür. Etkileşimli karo harita aşağıdaki koşullar
sağlanınca eklenir. 2026-12-17'de incelenen aday ve bulgular:
- **Aday:** `org.maplibre.compose:maplibre-compose` 0.22.0 (BSD-3-Clause; MapLibre Native BSD-2-Clause; ikisi de lisans açısından uygun).
  Android, iOS ve JVM hedefi var; bizimle aynı Kotlin 2.5.0 ve Compose 1.13.0 ile derlenmiş, yani **teknik olarak eklenebilir**.
- **Neden şimdi değil:**
  1. **Karo kaynağı bir maliyet/barındırma kararıdır (§0.4, kullanıcıya):** `tile.openstreetmap.org` kullanım politikası uygulamaların
     ağır kullanımını yasaklar. Ücretsiz üçüncü taraf sağlayıcılar (ör. OpenFreeMap) her harita açılışında vatandaşın IP adresini yurt
     dışındaki bir sunucuya gönderir: KVKK yurt dışı aktarım sorusu ve §3.2 "Türkiye'de veri merkezi" ilkesiyle çelişir. Anahtarlı ticari
     sağlayıcı (MapTiler vb.) aylık ücret + anahtar yönetimi ister. Önerilen yol: OSM verisinden **Kestel + çevresi için tek PMTiles
     dosyası** (Protomaps; bölge küçük, onlarca MB) üretip Türkiye'deki medya CDN'inde barındırmak; karo isteği bizim sunucumuza gider,
     ek sağlayıcı yok. Bu, barındırma sağlayıcısı seçilince (Açık Sorular) yapılabilir. OSM verisi ODbL: ekranda
     "© OpenStreetMap katkıda bulunanlar" atfı zorunlu.
  2. **Boyut ve eski cihazlar (§9):** Android'de yerel MapLibre kitaplığı (`maplibre-native-ffi-runtime-android`, tüm ABI'lerle 64 MB AAR)
     cihaz başına yaklaşık 15 MB ekler; bugünkü hata ayıklama APK'sı 22 MB. Düşük depolamalı/2 GB RAM'li telefonlarda harita bellek
     tüketimi ayrıca denenmeli. AAB ile ABI bölmesi zorunlu olur.
  3. **Olgunluk:** 1.0 öncesi; 0.22.0 ve yerel katman sürümü inceleme günü (2026-12-16/17) yayımlanmış, API'si sürümler arasında değişiyor.
  4. **iOS denenemez:** iOS tarafı yerel MapLibre çerçevesine bağlanır; Mac/cihaz yok (K-022), GitHub Actions kapalı. Derlenen ama hiç
     çalıştırılmamış bir harita, liste kadar güvenilir değil.
  5. **Erişilebilirlik ve çevrimdışı:** harita ekran okuyucuyla kullanılamaz; liste zaten birincil yol olmak zorunda (§9). Karolar
     çevrimdışı gelmez; liste kopyası gelir. Harita yalnızca ek görünüm olabilir.
- **Ağ gereksinimi (eklendiğinde):** yalnızca HTTPS karo/stil/yazı tipi adresleri (Android ağ güvenliği yapılandırması ve iOS ATS zaten
  HTTPS'e izin veriyor). Faz 5'te sertifika sabitleme gelirse karo alan adı da listeye girmeli. Karo isteğine jeton eklenmez (K-137'deki
  ayrı görsel istemcisi gibi). Konum yine yalnızca düğmeyle, bir kez (K-065); harita kendi konum katmanını açmaz.
- **Eklenme koşulları:** (a) karo kaynağı seçilmiş ve KARARLAR'a yazılmış, (b) maplibre-compose en az bir sürüm boyunca API'si
  değişmemiş ya da 1.0, (c) iOS'ta en az bir kez cihaz/simülatörde açılmış, (d) Android boyut artışı ölçülüp kabul edilmiş.
  Tasarım: liste ekranında "Liste / Harita" sekmesi, varsayılan liste; harita işaretine dokununca aynı ayrıntı ekranı.
- `TODO(VERİ)` / Açık Sorular: harita karo kaynağı ve barındırması (hosting kararıyla birlikte).

### K-131 — Mobil "Mahallem" ve çöp toplama günleri 🟡
CLAUDE.md §6.7, §17 ("Mahallem"); API K-085 (`feat/faz4-waste-collection`). Dal `feat/mobile-waste-collection` (`feat/mobile-poi` üstünde).
- **Mahallem telefonda saklanır** (`settings.myNeighborhood`, düz depo): misafir de kullanır. İlk açılışta seçim yoksa ve giriş yapılmışsa
  profildeki mahalle alınır ve kaydedilir; sonra telefondaki seçim geçerlidir. Ekrandan mahalle değiştirmek **profili değiştirmez**
  (profil düzenlemesi Profil sekmesinde kalır; iki ayrı yer kafa karıştırmasın diye ekranda "yalnızca bu telefonda saklanır" yazar).
  Kesinti ve anket ekranları aynı seçimi kullanır.
- **14 gün** istenir (`from` = İstanbul günü, `to` = +13): ±14 günlük taşımaları büyük ölçüde kapsar ve çevrimdışı kopya bir süre işe yarar.
  Kopya mahalle başına saklanır; gösterirken **geçmiş günler ve boş günler düşer** (dünkü kopya "bugün" demesin).
- Durum metinle + ikonla: Planlı / İptal / "Başka güne alındı: <gün>" / "Bu güne alındı (<gün> yerine)", varsa neden. Bilinmeyen tür "Diğer",
  bilinmeyen durum "Planlı" olarak gösterilir (not ve neden yine görünür). Saat serbest metindir (K-085).
- `configured: false` → "takvim henüz girilmedi" bandı (`TODO(VERİ)`, Temizlik İşleri). Kalan: sabah bildirimi (API'de yok).

### K-132 — Mobil kesintiler ve ana sayfa "Kesinti var" kartı 🟡
CLAUDE.md §6.2, §6.7; API K-086 (`feat/faz4-outages`). Dal `feat/mobile-outages` (`feat/mobile-waste-collection` üstünde).
- Hizmetler > **Kesintiler**: varsayılan olarak **Mahallem + ilçe geneli** (`?neighborhoodId=`); "Tüm mahalleleri göster" anahtarıyla
  süzgeçsiz liste. Mahalle seçilmemişse tümü gösterilir ve ekranda seçici vardır (seçim tüm ekranlar için Mahallem'i değiştirir, K-131).
- **Durum telefonda yeniden hesaplanır** (API'deki `outageStatus` ile aynı): Giderildi > Planlı > "Tahmini bitiş geçti" > Şu an sürüyor.
  Bitişi geçen ama personelin "giderildi" demediği kesinti **asla "giderildi" gösterilmez**. Sıra: süren, planlı (başlangıca göre), biten.
  Bitiş yoksa "başladı, bitiş saati bildirilmedi"; bitiş varsa "(tahmini)" yazılır.
- **Ana sayfa "Bugün":** süren kesintiler ve **bugün (İstanbul günü) başlayacak** planlı kesintiler, en çok 2 + "ve N kesinti daha";
  dokununca Kesintiler. Biten/giderilen kesinti kartta yer almaz. Kart en iyi çaba ile yüklenir (kütüphane kartı gibi): hata olursa son liste
  kalır, liste 5 dakikada bir yenilenir, durum her dakika yeniden hesaplanır. Duyurulardaki `OUTAGE` türü acil bandı olduğu gibi kalır.
- Ayrıntı: kurum adı ve varsa "arıza hattını ara" (numara paneldeki kayıttan; uygulama numara uydurmaz), "ani kesinti" uyarısı, kaynak notu.
  Ağ yoksa ayrıntı en son gösterilen listeden gelir.
- Kalan: kesinti push'u sunucuda (K-086); cihaz jetonu `feat/mobile-push` (K-091) birleşince ulaşır.

### K-133 — Mobil anketler 🟡
CLAUDE.md §6.7, §17 ("Anket → karar"); API K-087 (`feat/faz4-surveys`). Dal `feat/mobile-surveys` (`feat/mobile-outages` üstünde).
- Hizmetler > **Anketler**: `GET /surveys?neighborhoodId=<Mahallem>` (ilçe geneli + o mahalle), çevrimdışı okunabilir. Sıra API ile aynı:
  açıklar (en yakın bitiş önce), sonra kapananlar (en yeni önce); durum telefonda yeniden hesaplanır, saklı liste zamanında kapanır.
  Girişliyse `GET /me/survey-votes` ile "Oy verdiniz" işareti.
- **Oy pusulası:** tek seçimli soruda radyo düğmesi, çok seçimlide onay kutusu; en çok seçim sınırına gelince fazla dokunuş yok sayılır
  ve sınır yazılıdır. Sunucunun `ballotErrors` kuralı telefonda aynalanır: zorunlu boş soru ilk "Gönder"de işaretlenir, düzeltilince hemen
  kalkar. Bilinmeyen soru türü **tek seçimli** sayılır (fazla oy riski yok). Cevaplar seçenek sırasıyla gönderilir.
- **Gizlilik:** ekranda "seçimleriniz kimliğinizle ilişkilendirilmeden saklanır" yazar (sunucu K-087 böyle saklar). Oy giriş ister;
  misafire giriş düğmesi.
- **Sunucu yanıtları:** `SURVEY_ALREADY_VOTED` → "oyunuz alındı" (yanıtı kaybolan yeniden denemede çift oy yok, ilki sayıldı);
  `SURVEY_NOT_ELIGIBLE` → "profilinizdeki mahalle kapsamda değil" (uygunluk **profil** mahallesine göre; Mahallem telefonda olduğundan
  ekranda hedefli anket için not var); `SURVEY_CLOSED` → süre doldu; diğerleri genel hata metni. Idempotency-Key gerekmiyor: hesap
  başına tek oy kuralı sunucuda benzersiz kısıtla korunuyor.
- **Sonuçlar** yalnızca anket kapanınca ve belediye yayımlamayı seçtiyse (`resultsAvailable`); oy sayısı + yüzde (bir ondalık, Türkçe
  virgül), çubuk ekran okuyucudan gizli (metin aynı bilgiyi verir). Oylama sürerken sonuç gösterilmez (sürü etkisi olmasın).

### K-134 — Mobil kayıp ve bulunan eşyalar 🟡
CLAUDE.md §6.7, §9; API K-088 (`feat/faz4-lost-found`). Dal `feat/mobile-lost-found` (`feat/mobile-surveys` üstünde).
- **Liste** (Tümü / Kayıp / Bulundu), yeniden eskiye, 20'şer sayfa; ilk sayfa süzgeç başına çevrimdışı saklanır, sonraki sayfalar ağ ister.
  Listede telefon yoktur (API de vermez).
- **Ayrıntı:** açıklama, yer tarifi, mahalle, fotoğraflar. Fotoğraflar **uygulama içinde gösterilmiyor**: projede görsel yükleme kütüphanesi
  (Coil 3) henüz yok; kısa ömürlü bağlantı "Fotoğraf N'i aç" ile tarayıcıda açılır. Coil eklenince küçük resim + tam ekran (kalan iş).
  İlan sahibinin telefonu **yalnızca "telefonu göster" ile ve girişliyse** istenir (`/contact`); güvenlik notu (kalabalık yerde buluşun,
  ön ödeme yok) gösterilir.
- **İlan ver** giriş ister. Alanlar ve sınırlar API ile aynı: tür + kategori zorunlu, başlık 3–80, açıklama 10–1000, tarih bugün…60 gün önce
  (yalnız bu günler seçilebilir), yer tarifi ≤120 ("açık ev adresi yazmayın"), telefon isteğe bağlı ve Türk cep numarası olarak +90'lı biçime
  çevrilir. En çok **3 fotoğraf**, şikayetteki seçici/küçültme/EXIF silme hattıyla (K-068). Fotoğraflar çevrimdışı kuyruğa alınmaz:
  ilan acil değil ve kişisel fotoğrafı telefonda bekletmemek için gönderim başarısızsa ekranda kalır, kullanıcı yeniden dener.
- **Idempotency-Key** ilk gönderimde üretilir ve kabul edilene kadar her denemede aynıdır (çift ilan yok). Sunucu yanıtları metne:
  `LOST_FOUND_LIMIT` (5 açık ilan), `LOST_FOUND_DATE_INVALID`, `MEDIA_TYPE_UNSUPPORTED`; inceleme gerekirse "belediye inceledikten sonra
  yayımlanacak".
- **İlanlarım:** durum (İncelemede / Yayında / Yayımlanmadı + neden / Kapandı), yayında kalma süresi; "Eşyaya kavuştum" ve "İlanı geri çek"
  **onay sorusuyla** (fotoğraf ve telefon silinir, geri alınamaz; §9).

### K-151 — Faz 4 ekranlarında çevrimdışı, hata ve boş durumlar 🟡
CLAUDE.md §9 ("çıkmaz sokak yok", çevrimdışı), §14. Dal `feat/mobile-states-review`.
- **Gözden geçirme sonucu:** önemli yerler, çöp günleri, kesintiler, anketler, kayıp/bulunan ve etkinlikler listeleri üç durumu da
  ayırıyor: (1) ağ yok ve kopya yok → hata ekranı, "Tekrar dene" + "Telefonla ulaşın"; (2) kayıtlı kopya var → kopya + "İnternet
  bağlantısı yok" bandı (ne zaman kaydedildiği yazılı); (3) sunucu boş döndü → hata değil, düz bir cümle. Ayrıntı ekranları da ağ
  yoksa listedeki kopyaya düşüyor (K-130…K-134). Kod değişikliği gerekmedi.
- **Test** (`Faz4StatesTest`): 6 ekran × 3 durum × %100/%200 yazı; her durumda beklenen metin/düğme ve erişilebilirlik denetimi (K-095).
- Bilinen küçük eksik: anket ayrıntısında **sonuçlar bölümü** yüklenemezse yalnızca "Tekrar dene" var (ekranın kendisi hata verirse
  "Telefonla ulaşın" da var). Sonuçlar bilgi amaçlı olduğundan bırakıldı.
- Boş durum ekranları bilinçli olarak eylem düğmesi göstermez (ör. "Şu an bildirilmiş bir kesinti yok"); ilan ve şikayette "yeni" düğmesi
  zaten ekranın üstündedir.
- `A11yHost` dili Türkçeye sabitler (K-137 ile aynı değişiklik; testler Türkçe metin arıyor).

### K-135 — Mobil çok dilli altyapı 🟡
CLAUDE.md §9 ("Çok dilli"), §13 Faz 4. Dal `feat/mobile-i18n` (`feat/mobile-lost-found` üstünde).
- Metinler zaten Compose Multiplatform kaynaklarında (§0.7); çeviri `composeResources/values-<dil>/strings.xml` dosyasına eklenir,
  **eksik anahtar Türkçeye düşer** (boş metin yok).
- **Uygulama içi dil seçimi**, Compose Multiplatform belgesindeki yöntemle (`LocalAppLocale`): Android'de Configuration'ın dili, iOS'ta
  `AppleLanguages`, JVM test hedefinde `Locale.default`. Kökte `key(dil)` ile tüm ekran yeniden çizilir; gezinme denetleyicisi bunun
  dışında olduğundan kullanıcı Profil'de kalır.
- **Varsayılan Türkçe, telefonun diline uyulmaz:** diğer diller kısmi olduğu için İngilizce telefonda yarı İngilizce yarı Türkçe ekran
  çıkmasın. Seçim Profil → "Dil / Language" (başlık iki dilde, dil adları kendi dilinde: "Türkçe", "English"); telefonda saklanır.
- **İngilizce iskelet:** sekmeler, hızlı işlemler, hata/çevrimdışı metinleri, acil 112 kutusu, gün adları, Faz 4 ekran başlıkları.
  Ana dili İngilizce birinin gözden geçirmesi yayından önce gerekir. Arapça/Rusça gibi diller belediyeyle ihtiyaç teyit edilince
  (§9); Arapça için sağdan sola yerleşim ayrıca denenmeli (Compose destekler, ekranlar denenmedi).
- Bilinen sınır: sayı biçimleri (mesafe "1,2 km", yüzde) Türkçe ondalık virgülle kalır; tarih/gün adları kaynaklardan gelir.
- Testler: `StringResourcesTest` (çeviri anahtarı Türkçede var, yer tutucular aynı, Türkçe anahtarlar benzersiz), `LanguageSwitchTest`
  (EN seçilince çevrilmiş metin, çevrilmemiş için Türkçe görünür).

### K-150 — Mobil İngilizce çevirinin tamamlanması 🟡
CLAUDE.md §0.7, §9; K-135'in devamı. Dal `feat/mobile-i18n-en-complete`.
- `values-en/strings.xml` artık Türkçedeki **584 anahtarın hepsini** içerir, aynı sırada. K-135'teki "eksik anahtar Türkçeye düşer"
  kuralı kod olarak durur ama sunulan dil için kullanılmaz: İngilizce seçen kişi ekranın ortasında Türkçe görmesin.
- **Yeni test** (`StringResourcesTest.completeLanguagesHaveEveryTurkishKey`): uygulamada seçilebilen her dil (`COMPLETE` listesi,
  şimdilik `values-en`) Türkçedeki her anahtarı boş olmayan metinle içermek zorunda. Yeni Türkçe metin ekleyen her değişiklik
  İngilizcesini de eklemek zorunda kalır. Yer tutucu denetimi (K-135) aynı kalır.
- Çeviri ilkeleri: sade dil (§9), "complaint" yerine genel ekranlarda "report/request", kurum adları (KVKK, BUSKİ, Web İhbar, muhtar)
  Türkçe bırakılıp gerekirse açıklandı; kesme işareti `’` (XML kaçışı gerekmez). Dil adları kendi dilinde ("Türkçe", "English").
- **Ana dili İngilizce birinin gözden geçirmesi yayından önce yine gerekir** (KVKK metni dahil; hukuki metnin İngilizcesi bilgi
  amaçlıdır, bağlayıcı olan Türkçe metindir — hukuk incelemesinde teyit edilmeli).
- `LanguageSwitchTest` artık İngilizce açıklamayı bekler; `A11yHost` dili Türkçeye sabitler (K-137 ile aynı değişiklik).
- **Birleştirme notu:** `feat/mobile-images` (K-137) `lf_open_photo` anahtarını siler ve `gallery_*`, `lf_photo_*` ekler. O dalın
  İngilizceleri de eklendi; iki dal birleşince `lf_open_photo` İngilizce dosyadan da silinmeli (test "values'ta yok" diye yakalar).

### K-136 — Mobil nöbetçi eczane "Bana en yakın" 🟡
CLAUDE.md §6.5, §10.1. Dal `feat/mobile-pharmacy-nearest` (`feat/mobile-i18n` üstünde).
- Konum yalnızca düğmeye basınca, bir kez (K-065); mesafe telefonda (K-130'daki `Geo`), konum gönderilmez. Red/kapalı: bilgi bandı, liste
  olağan sırasıyla.
- **Sıra:** şu an nöbette olanlar her zaman önce (uzaktaki açık eczane, yanı başındaki henüz açılmamış eczaneden yararlıdır), sonra her
  grupta en yakın; koordinatı olmayan eczane grubunun sonunda kalır. Kartta "Uzaklık (kuş uçuşu)". Dakikalık yeniden hesaplamada da korunur.
- Kalan: harita görünümü (MapLibre ertelendi, K-138), ana sayfa kartında "en yakın 2" (ana sayfa konum istemiyor; ayrı karar).

### K-137 — Mobil görseller: manzara galerisi ve kayıp/bulunan fotoğrafları 🟡
CLAUDE.md §3.1 (Coil 3), §6.2, §7, §9, §10.1. Dal `feat/mobile-images` (`feat/mobile-pharmacy-nearest` üstünde).
- **Bağımlılık:** Coil 3.7.0 (`coil-compose`, `coil-network-ktor3`), lisans **Apache-2.0** (Okio da Apache-2.0; `docs/LISANSLAR.md`).
  Neden: §3.1 zaten Coil 3'ü öngörüyor; Android + iOS (+ test için JVM) tek ortak kodla çalışan, bellek + disk önbellekli ve
  küçültmeli olgun tek seçenek. 3.7.0 bizimle **aynı Kotlin (2.5.0) ve Compose (1.13.0)** ile derlenmiş (K-021 kuralı: klib ≤ bizim
  sürüm). Ağ için ayrı motor eklenmez: `coil-network-ktor3` bizim platform motorumuzu (OkHttp / Darwin) kullanır.
- **Ayrı görsel istemcisi** (`createImageHttpClient`): aynı motor, ama taban adres, JSON ve **Authorization başlığı yok** — erişim
  jetonu CDN'e ya da imzalı depolama bağlantısına asla gitmez. Görsel adresleri her zaman sunucunun verdiği tam adreslerdir.
- **Manzara galerisi** (ana sayfa, `GET /home` → `gallery`): yalnızca adresi ve fotoğrafçısı olan fotoğraflar (§7: fotoğrafçı adı
  zorunlu alt yazı), sunucu sırasıyla. Alt yazı: başlık, yer, "Fotoğraf: <ad>", "1 / N". 8 sn'de bir yavaş geçiş; **durdur/başlat
  düğmesi** (WCAG 2.2.2: kendiliğinden hareket eden içerik durdurulabilmeli), parmakla kaydırırken durur. Yazının okunması için
  fotoğrafın altında koyu geçişli perde (beyaz yazı). Fotoğraf yoksa (CDN ayarsız, `MEDIA_PUBLIC_BASE_URL` boş) ya da
  yüklenemezse eski düz renkli kahraman alanı görünür; yaşlı modunda galeri yok (K-092). Disk önbelleği açık: yavaş ağda ve
  çevrimdışıyken son görülen fotoğraflar gelir.
- **Uygulamaya gömülü yedek fotoğraf (§7) eklenmedi:** lisansı/izni belgeli Kestel fotoğrafı yok; internetten rastgele görsel
  kullanılmaz. `TODO(VERİ)`: belediye arşivinden ya da kendi çekimimizden 3-4 fotoğraf + fotoğrafçı + izin yazısı.
- **Kayıp/bulunan** (K-134'ün "tarayıcıda aç" bağlantılarının yerine): küçük resim şeridi (sunucunun `thumbUrl`'ü varsa o), dokununca
  tam ekran; yüklenemezse "Tarayıcıda aç" yedeği. Kişisel fotoğraf ve kısa ömürlü imzalı bağlantı olduğundan **disk önbelleği
  kapalı**, yalnızca bellek (ekran açıkken).
- Testler: `HomeGalleryMappingTest` (adres/fotoğrafçı süzgeci, sıra), `MediaA11yTest` (alt yazı, durdur düğmesi, küçük resim etiketi
  ve 48dp, tam ekranı kapatma; %100 ve %200). Testler ağa çıkmaz (`example.invalid`).
- Test düzeltmesi: `A11yHost` artık dili Türkçeye sabitler (dil testi kendi dilini verir). JVM'in yerel ayarı İngilizceyse K-135'te
  çevrilen metinler İngilizce çıkıyordu; Türkçe metin arayan denetim (yeni galeri testi) bu yüzden düştü.
### K-140 — Panel içerik yönetimi ekranları (K-080 uçları) ✅
- Beş ekran `/content/*` altında: semt pazarları, duyurular, acil numaralar, mahalle ve muhtarlar, manzara galerisi. Roller API'deki `CONTENT_ROLES` ile aynı
  (`CONTENT_EDITOR`, `ADMIN`, `SUPER_ADMIN`); menü girdileri `CONTENT` listesini kullanır, bu yüzden başka rol göremez ve sayfa `Forbidden` gösterir.
- **Kaynak ve kontrol günü** (CLAUDE.md §0.2): pazar, acil numara ve mahalle/muhtar formlarında zorunlu; ileri tarih ya da boş kaynak gönderilmeden
  Türkçe uyarıyla durdurulur (aynı kural API'de de var, API karar verir). Formlar `noValidate`: tarayıcının yabancı dilli kutusu yerine kendi mesajımız.
- **Takvim ekleme/silme:** pazar haftalık kuralı ve istisnası "ekle + sil" olarak sunuldu; API'de PATCH var ama düzenleme ekranı yok (yanlış girileni silip
  yeniden eklemek 2 dokunuş; çakışma `MARKET_RULE_EXISTS` / `MARKET_EXCEPTION_EXISTS` Türkçe gösterilir). Gerekirse düzenleme sonraki dilimde.
- **Duyuru bildirimi** geri alınamaz (API `ANNOUNCEMENT_PUSH_SENT`): gönderilmiş duyuruda onay kutusu yerine "Bildirim gönderildi" yazısı çıkar; saatler
  Türkiye saatiyle yazılır, API'ye `+03:00` ofsetli gider (K-031). Bitiş saati boşsa gün sonu (23:59), bitiş günü de boşsa süresiz.
- **Galeri:** dosya + fotoğrafçı + lisans zorunlu; `MUNICIPALITY_PERMISSION`/`CONTEST_CONSENT` için izin kaydı, CC lisansları için özgün bağlantı
  (API ile aynı kural, CLAUDE.md §7). EXIF/GPS temizliğini API yapar; panel yalnızca bunu söyler. Önizleme API'nin kısa ömürlü imzalı adresi; yoksa metin.
- Silme ve "listeden kaldır" işlemleri satır içi onay ister (§9). Mahalle silme ucu API'de yok; mahalle yalnızca eklenir/düzenlenir.
- Eksik gördüklerim API'de (uydurma yok): mahalle silme/pasife alma, pazar kuralı için panel dışı tek uç yok; duyuru için gönderim raporu ucu bildirim merkezi
  (K-036) altında, bu ekranda yalnızca "istendi/gönderildi" rozeti var.

### K-141 — Panel randevu ayarları K-109 uçlarına bağlandı ✅
- Hizmet sayfası artık `GET /admin/services/{id}` ile okunur (birimin tüm listesini çekip süzmek yok); başka birimin hizmeti API'de 404 verir, sayfa "bulunamadı ya da yetkiniz dışında" der. Birim seçici, hizmetin kendi biriminden gelir.
- Randevu ayarları sayfasında "Süren ve yaklaşan kapanışlar" (`GET /admin/units/{id}/slot-exceptions`, varsayılan "şu andan sonra"): aralık, kapsam (birim / hizmet adı), neden. Yeni kapanış kaydedilince liste yenilenir.
- "Kapanışı kaldır" (`DELETE /admin/slot-exceptions/{id}`, müdür ve üstü) önce satır içi onay ister ve **neyin geri gelmediğini** söyler: kapanışın iptal ettiği randevular iptal kalır. Başarı mesajı API'nin `reopenedSlots` sayısını gösterir.
- `SERVICE_NAME_TAKEN` (hizmet adı çakışması) ile `UNIT_NAME_TAKEN` (birim adı) ayrı Türkçe metinle gösterilir; ikisi de `tr.errors`.
- API tarafında eksik görmedim: geçmiş (bitmiş) kapanışları listelemek için `from` verilebiliyor ama panel şimdilik yalnızca ileriye bakıyor.

### K-142 — Panel Faz 4 içerik ekranları ✅
- **Etkinlik** (K-083): taslak kaydedilir, "Yayınla" onaylıdır ve geri alınamaz (API `EVENT_PUBLISHED`); yayındaki etkinliğe "Sil" gösterilmez, yalnızca "İptal et": neden zorunlu
  (boşken buton kapalı), vatandaşa gösterilir ve hatırlatma kuranlara bildirim gider. Durum (`Taslak/Yayında/İptal/Sona erdi`) API'nin alanlarından, bitiş boşsa 3 saat kuralıyla
  türetilir (API `effectiveEnd` ile aynı).
- **Haritadaki yerler** (K-084): enlem/boylam ve kaynak + kontrol günü zorunlu; eczane ve pazar yerleri bu listede değil (kendi ekranlarından gelir). "Haritadan kaldır" silmez, geri alınır.
- **Çöp toplama** (K-085): mahalle süzgeci; haftalık gün ekle/sil, istisna ekle/sil. Çakışma `WASTE_EXCEPTION_EXISTS` Türkçe. Takvim verisi belediyeden gelene dek boş (`TODO(VERİ)`).
- **Kesinti** (K-086): bildirim isteği kayıtta ya da sonradan; gönderilmemişse geri çekilir, gönderilmişse rozet "Bildirim gönderildi: N kişi" ve geri alma düğmesi gizlenir. "Giderildi"
  onaylıdır; sonrasında düzenleme düğmesi gizlenir (`OUTAGE_RESOLVED`).
- **Anket** (K-087): soru editörü yalnızca taslakta; yayından sonra yalnız başlık/açıklama/bitiş/sonuç görünürlüğü (`SURVEY_PUBLISHED`). Seçenekler satır satır; en az 2 farklı, en çok 10 (aynı
  sınırlar API ile). Sonuçlar sayı + yüzde + katılım **yazıyla**; çubuk yalnızca süs (`aria-hidden`).
- Ortak: listeler süzgeçleri adreste taşır, 25/50'lik sayfalama; tüm formlar `noValidate` + Türkçe uyarı; silme/geri alınamaz işlemler satır içi onaylı.
- API'de eksik (uydurulmadı): etkinlik için bildirim gönderim raporu ucu, anket soru düzenleme (yayından sonra bilerek yok), çöp takvimi için PATCH ekranı (API'de var; ekle/sil yeterli sayıldı),
  POI/etkinlik için toplu içe aktarma.

### K-079 — Panel ana sayfası: günün özeti ✅
- Ana sayfa `GET /admin/dashboard/summary?date=` ile dolar. API bu ucu `CONTENT_EDITOR` dışındaki tüm personele açar; içerik editörü için istek **hiç atılmaz**, onun yerine rolüne açık menü
  girdileri "Hızlı erişim" olarak gösterilir (403 ile karşılaşmamak için; menü API rol listeleriyle aynı, K-071).
- Kapsamı API belirler (`ALL_UNITS` / `OWN_UNITS`); ekran bunu **yazıyla** söyler ("Yalnızca birimleriniz" / "Tüm birimlerin toplamı") ki bir müdür kendi sayısını tüm ilçe sanmasın.
- "İlgilenmeniz gerekenler": süresi aşılan şikayet (herkes) ve denetim bekleyen bildirim (yalnız müdür ve üstü; moderasyon kuyruğu onlara ait). Her uyarı, doğru süzgeçli listeye bağlanır
  (`/complaints?sla=1`, `?moderation=FLAGGED`). Tıklanan sayfaya rolü yetmiyorsa (ör. kütüphane görevlisi → şikayet) bağlantı hiç çıkmaz.
- Gün seçici randevu masasıyla aynı kalıp (önceki/sonraki gün, bugün). Şikayet sayıları gün seçiciden bağımsızdır (açık/geciken **şu anki** durum); yalnızca "bugün gelen" ve randevular seçilen güne bağlıdır — API böyle tanımlıyor.
- Memnuniyet son 30 günün ortalaması; puan yoksa "henüz puan verilmedi" der (0 değil). Ondalık virgül Türkçe.
- API hatasında sayfa bozulmaz: hata kutusu + "Yenile" bağlantısı, menü yerinde. Önbellek yok (`no-store`); sayfa her açılışta taze okur.
- API'de eksik (uydurulmadı): grafik/ısı haritası (§8.1) için mahalle ve kategori dağılımı uçları yok (`complaint-reports` ayrı); özet kütüphane doluluğunu içermiyor. Bunlar ayrı bir dilimde `complaints/reports` ve kütüphane ekranına bağlı kalır.

### K-126 — Kayıp / bulunan ilanında "bildir" 🟡
CLAUDE.md §6.7 (moderasyonlu pano), K-088'in "Kalan" maddesi. Kod: `apps/api/src/lost-found`, tablo `lost_found_reports`.
- **Kim:** giriş yapmış vatandaş, açık (yayında ya da incelemede) bir ilanı gerekçeyle bildirir: `SPAM`, `SCAM` (dolandırıcılık, ör.
  "ödül için önce para gönderin"), `OFFENSIVE`, `PERSONAL_DATA` (başkasının kimlik no'su, adresi), `OTHER`; isteğe bağlı not
  (≤300, yalnız moderatör görür). Kendi ilanı bildirilemez (409); kişi başına ilan başına **bir** bildirim (UNIQUE; tekrar ve çift
  dokunuş aynı yanıtı alır, iki kez sayılmaz).
- **Eşik = 3 farklı kişi** (varsayım; belediye moderasyon kapasitesine göre değişebilir): yayındaki ilan **kendiliğinden
  incelemeye alınır** (`PENDING_REVIEW`, `moderationReasons += REPORTED`), herkese açık listeden düşer; moderatör onaylarsa geri
  gelir, reddeder ya da kaldırırsa kapanır. Tek kişi ilanı indiremez; üç kişi indirebilir ama silemez — son söz moderatörde.
  Eşik geçişi satır üzerinde tek koşullu UPDATE: eşzamanlı bildirimlerde ilan bir kez tutulur (6 kişi × çift dokunuş testi).
- **Kötüye kullanım:** hesap başına 24 saatte en çok 10 bildirim (429). Bildiren kişi panelde **gösterilmez** (moderatör yalnızca
  gerekçe, not, zaman görür); ilan sahibine bildirim sayısı söylenmez, yalnızca `REPORTED` incelemede olduğu görünür.
- **Moderatör:** `?reported=true` kuyruğu (en çok bildirilen önce); onay / ret / kaldır açık bildirimleri kapatır ve sayacı sıfırlar;
  yayındaki uygun ilan için "bildirimleri kapat" (`dismiss-reports`, denetim kaydıyla). Kapandıktan sonra gelen yeni bildirimler
  sıfırdan sayılır.
- **KVKK:** "Verilerimi indir" `lostFoundReports` içerir. Hesap anonimleşince bildirim sayılmaya devam eder; bildiren ve not silinir.
- Kalan: panel arayüzü ve mobil "Bildir" düğmesi (`TODO`: mobil ve panel dalları), eşiğin panelden ayarlanması.

### K-123 — OWASP ZAP taraması ve NUL bayt koruması 🟡
CLAUDE.md §10.2, §13 Faz 5. Sonuçlar: `docs/GUVENLIK-TARAMASI.md`; betikler `infra/zap/`.
- **Nasıl:** ZAP Automation Framework planı OpenAPI sözleşmesini içe aktarır (270 işlem), pasif + aktif tarar; **misafir,
  vatandaş, yönetici** kimlikleriyle ayrı koşar (jetonlar yerel API'nin sırrıyla üretilir, yalnızca yerel/atılabilir ortam;
  yerel olmayan hedef ve adında `zap|test` olmayan veritabanı reddedilir). Kimlikli koşumda `DELETE /me` ve çıkış uçları
  sözleşmeden çıkarılır: ilk koşumda vatandaş taraması kendi hesabını ilk dakikalarda silip kalan süreyi kimliksiz geçirdi.
- **Ölçüt:** ZAP uyarıları + tarama süresince API logundaki sunucu hataları (ZAP 500'leri her zaman uyarıya çevirmez).
- **Bulgu ve düzeltme:** `\u0000` içeren girdi PostgreSQL'de 22021 → 500 veriyordu. `RejectNulBytePipe` (genel, doğrulamadan
  önce) gövde/sorgu/yol parametrelerinde NUL'u 400 `VALIDATION_FAILED` ile reddeder; temizlemez (meşru istemci NUL göndermez).
- **Yanlış pozitifler** (gerekçeli, raporda): `appVersion` "Path Traversal" (dosya yolu kullanımı yok), JSON yanıtta "kalıcı XSS"
  (taramanın yazdığı veri; JSON + nosniff + CSP, kodlama gösterim katmanında).
- **Sonuç:** doğrulanmış yüksek/kritik bulgu **0**, sunucu hatası **0** (son koşum). Faz 5 kabulünün güvenlik kısmı için
  üretime eş ortamda tekrar ve MobSF gerekiyor (Açık Sorular: barındırma).

### K-124 — Hedef ölçek yük testi hazırlığı 🟡
CLAUDE.md §11, §13 Faz 5. Ayrıntı ve koşum adımları: `docs/YUK-TESTI.md` §5; betikler `infra/k6/`.
- **Açık model:** `target-mix.js` istek hızını sabitler (`ramping-arrival-rate`); API yavaşlarsa istemci yavaşlamaz, gecikme ve
  "düşen yineleme" olarak görünür. Profiller: `smoke` (20 istek/sn), `peak` (2 dk artış, 5 dk 2500 istek/sn), `spike` (1 dk sakin →
  10 sn'de 3000 istek/sn), `soak` (60 dk 300 istek/sn).
- **Trafik karışımı varsayımdır** (ölçülmüş kullanıcı davranışı yok): ~%88 herkese açık okuma (ana sayfa %30, eczane %15, pazar %12,
  duyuru %10, uygulama ayarı %8, diğerleri), ~%10 girişli okuma (`/me`, randevularım, bildirimlerim). OTP payı varsayılan **0**: tek
  yük üreticisi tek IP'dir ve IP sınırına takılır; açılırsa (`OTP_WEIGHT`) 429 beklenen yanıt sayılır. Beta trafiğiyle güncellenecek.
- **Eşikler = §11 SLO'ları, önbelleksiz yol:** okuma ve girişli uçlarda p95 < 400 ms, p99 < 1 s, hata < %0,5. Üretimde okumaların
  çoğu CDN'den gelecek; bu betik API'nin kendisini ölçer (en kötü durum).
- **Randevu açılışı:** `booking-open.js` 3000 vatandaşı 10 sn içinde 300 slota (her biri 5 kişilik) gönderir; her vatandaş en çok
  3 slot dener. Doğruluk DB'de `verify-booking.sql` ile denetlenir (fazla dolu slot, sayaç uyuşmazlığı, aynı kişiye iki randevu = 0).
  Her vatandaşa baştan bir VU ayrılır; geç kalan VU "hiç denemeyen vatandaş" olur ve çekişmeyi gizler.
- **`DATABASE_POOL_MAX`** (varsayılan 10 = sürücünün varsayılanı, 1–200): kopya başına havuz. PgBouncer arkasında
  kopya sayısı × havuz < PgBouncer istemci sınırı. K-104 bulgusu 2 kapandı.
- Hedef ölçekte koşum **yapılmadı**: geliştirme kabı (4 vCPU, API + DB + yük üreteci aynı makinede) anlamlı sonuç vermez. Gerçek
  koşum, barındırma seçilince üretime eş bir hazırlık ortamında ve ayrı yük üreticisi makine(ler)den yapılır (Açık Sorular: barındırma).

### K-125 — Redis ortak hız sınırı ✅
CLAUDE.md §5.1, §10.2, §11. K-006 (OTP'de DB sayımı) ve K-030'daki "süreç içi sayaç, Redis gelince ortak sınırlayıcı" notunu kapatır.
- **`RateLimiter` (global modül):** sabit pencereli sayaç; Redis'te `INCR` + `PEXPIRE` tek Lua betiğinde → eşzamanlı isteklerde
  sınır **aşılamaz**, pencere tüm API kopyalarında ortaktır. Gerçek Redis'te iki "kopya"dan 200 eşzamanlı istek → tam sınır kadar izin;
  OTP'de aynı numaraya 50 eşzamanlı istek → tam 5 SMS (K-006'daki birkaç fazla gönderim kapandı).
- **Anahtarlarda kişisel veri yok:** `kestelim:rl:<kapsam>:<HMAC(OTP_PEPPER, kimlik)>`; telefon ve IP Redis'te açık durmaz, sayaç
  pencere bitince kendiliğinden silinir (en çok 1 saat).
- **Redis yoksa / çökükse istek beklemez:** çevrimdışı kuyruk kapalı, komut zaman aşımı 250 ms; yanıt gelmezse
  OTP **veritabanı sayımına** (kopyalar arası doğru, yoğunlukta birkaç fazla olabilir — eski davranış), panel girişi IP sınırı
  **süreç içi sayaca** döner (hesap kilidi asıl fren olarak DB'de). Uyarı dakikada en çok bir kez loglanır. Redis sonradan gelirse
  bağlantı kendiliğinden kurulur; açılışı bloke etmez.
- **Sayılanlar:** reddedilen istekler de sayaçta (pencere ilk istekle başlar, uzamaz). Kapsamlar: `otp-phone` (saatte
  `OTP_MAX_PER_PHONE_PER_HOUR`), `otp-ip` (saatte `OTP_MAX_PER_IP_PER_HOUR`), `staff-login-ip` (15 dk'da 30, sabit).
- **Bilinçli olarak eklenmeyen:** tüm API için IP başına genel sınır. Türkiye'deki mobil operatörlerde CGNAT yaygın; binlerce vatandaş
  tek IP'den gelebilir, genel IP sınırı gerçek kullanıcıyı keser. Okuma yükü CDN/önbellekte karşılanır (§11); kötüye kullanım
  görülürse kullanıcı/cihaz anahtarlı sınır ayrı iş. OTP IP sınırı (varsayılan 20/saat) için de CGNAT riski Açık Sorular'da: beta
  trafiğiyle gözden geçirilmeli.
- Testler: birim (bellek, Redis sahte, hata → geri dönüş, anahtarda telefon/IP yok), gerçek Redis (`TEST_REDIS_URL`; atomiklik, pencere
  bitişi, erişilemeyen Redis'te < 1 sn'de geri dönüş, OTP 50 eşzamanlı → 5 SMS).

### K-127 — Yarışma fotoğrafını manzara galerisine alma 🟡
CLAUDE.md §7 (fotoğraf hakları, "ayın fotoğrafı galeride"), K-089'un "Kalan" maddesi. Dal `feat/api-faz5-contest-gallery`. Kod: `apps/api/src/photo-contest`; uç: `docs/API.md` "Galeriye alma".
- **Ayrı izin:** K-089'daki zorunlu hak onayı "belediyenin **yarışma kapsamında** göstermesi" içindir; galeride süresiz gösterim bunun dışına taşar. Bu yüzden gönderimde **isteğe bağlı, ayrı** `galleryConsent` kutusu ("yarışmadan sonra da galeride fotoğrafçı adımla gösterilebilir"); zamanı `gallery_consent_at` olarak saklanır. İzin yoksa fotoğraf galeriye alınamaz (409). İzin vermemek yarışmaya katılımı etkilemez (§10.1: açık rıza ayrı ve isteğe bağlı).
- **Ne zaman / kim:** yalnızca sonuç açıklandıktan sonra (`RESULTS`; sonuç oylamadan sonra oynamasın ve personel sıralamayı görerek karar versin), `CONTENT_EDITOR/ADMIN/SUPER_ADMIN`. Yalnızca birinciyle sınırlanmadı: eşit oyda birden çok kazanan olabilir ve ödül kararı belediyenin (K-089); yanıt ve denetim kaydı sırayı ve oy sayısını taşır.
- **Dosya:** saklanan (zaten EXIF/GPS'siz) bayt yeniden doğrulanıp `gallery/<uuid>` olarak **kopyalanır**; galeri yarışma dosyalarına bağlı kalmaz. Tarama sürüyorsa (`PENDING`) 409, virüslü/başarısız ise 409; `UNSCANNED` (tarayıcı kurulu değil) kabul edilir — personelin doğrudan galeri yüklemesi de taranmıyor, aynı seviye. Kayıt hatasında kopya silinir.
- **Kayıt:** `gallery_photos.contest_entry_id` (UNIQUE) → gönderi başına tek galeri kopyası (eşzamanlı isteklerde de); lisans `CONTEST_CONSENT`, fotoğrafçı gönderideki ad, `licenseNote` = yarışma adı + sıra + oy + izin tarihi. Başlık/yer/sıra/görünürlük isteğe bağlı değiştirilebilir; sonra normal galeri uçlarıyla düzenlenir. Denetim `PHOTO_CONTEST_ENTRY_TO_GALLERY`; `/gallery`, `/home` önbelleği geçersiz kılınır.
- **KVKK / hesap silme:** hesap silinince galeri kopyası **hemen gizlenir** (`active=false`), saatlik yarışma işi satırı ve dosyayı siler (denetim kaydı `GALLERY_PHOTO_DELETED`, aktör sistem). Gerekçe: fotoğrafçı adı kişisel veri olabilir ve izin hesaba bağlı verildi; telif lisansının hesap silmeyle bitip bitmediği hukuki bir soru — muhafazakâr tarafta kalındı (Açık Sorular). "Verilerimi indir" `galleryConsentAt` içerir. Galeri iznini hesabı silmeden geri alma ucu henüz yok (kişi belediyeye başvurur; personel galeriden siler).
- **Kalan:** panel düğmesi ve mobil gönderim formunda ikinci onay kutusu; "ayın fotoğrafı" seçimi; izni uygulamadan geri alma.
### K-128 — KVKK belge taslakları ve RUNBOOK olay müdahalesi 🟡
CLAUDE.md §10.1, §11, §13 Faz 5. Dal `feat/api-faz5-kvkk-runbook`. Belgeler: `docs/KVKK/saklama-ve-imha-politikasi.md`, `docs/KVKK/isleme-envanteri.md`, `docs/KVKK/aydinlatma-metni-tam.md`, `docs/RUNBOOK.md`.
- **Politika = kodun bugünkü davranışı.** Saklama tablosunun her satırı bir tabloya ve onu silen/anonimleştiren koda dayanır; kodda olmayan "planlanan" diye işaretlenir. Yasal süreler (şikayet/randevu arşivi, denetim kaydı) uydurulmadı: `TODO(VERİ)`. Yeni modül için 4 adımlı kontrol listesi (belge satırı, silme/anonimleştirme, dışa aktarma, KVKK testi).
- **Uygulamadaki aydınlatma metni değişmedi (1.0).** Yeni modüller 1.0'da yok; kapsamlı 2.0 taslağı hukuki incelemeye ayrı belge olarak verildi. Metni değiştirmek mobil + API `KVKK_NOTICE_VERSION`'ı birlikte artırmayı ve herkesten yeniden onay almayı gerektirdiği için hukukçu onayından önce yapılmaz.
- **İhlal süreci:** geliştirici veri işleyendir; belediyeye gecikmeden bildirir, Kurul'a 72 saatlik bildirim veri sorumlusunundur (Kurul 2019/10). RUNBOOK'ta sınırlama, kanıt koruma, kapsam belirleme ve oturum iptali SQL'leri (yerel şemada denendi).
- **Bulunan eksik:** süresi dolmuş/iptal edilmiş yenileme jetonları silinmiyordu (politika §5) → K-110 (`feat/api-faz5-token-retention`).
- **RUNBOOK SQL'leri** (bakım modu, zorunlu güncelleme, oturum iptali, eczane çalışma geçmişi) yerel PostgreSQL'de geri alınan bir işlemde çalıştırılıp doğrulandı.


### K-143 — Panel kayıp/bulunan ilanları moderasyon ekranı ✅
- `/content/lost-found` (CONTENT_EDITOR, ADMIN, SUPER_ADMIN; API `MODERATION_ROLES` ile aynı). Uçlar K-088 + K-126 (dal `feat/api-faz4-lost-found-report`): liste, onay, ret, kaldır, bildirimleri kapat.
- Beş sekme adreste (`?view=`): **Onay bekleyenler** (`status=PENDING_REVIEW`, API eskiden yeniye verir — kimse sonsuza dek beklemez), **Bildirilenler** (`status=PUBLISHED&reported=true`, en çok bildirilen önce),
  Yayında, Reddedilenler, Kapananlar. Tür ve kategori süzgeci; 20'lik sayfalama (API `page`, panel adresi `offset`).
- Kartta "Neden kuyrukta" yazıyla (hakaret / kişisel veri / üç vatandaş bildirdi) ve yalnızca **bakılmamış** bildirimler (neden + not + zaman). Düğmeler API durum kurallarıyla aynı: onay/ret yalnızca bekleyende,
  kaldır açık ilanda, "Bildirimler yersiz" yalnızca yayında ve bildirimi olan ilanda. Başka görevli önce karar verdiyse `LOST_FOUND_NOT_PENDING` Türkçe çıkar.
- **Ret nedeni ilan sahibine gösterilir** (3-300 karakter, boşken gönderilmez); kaldırmada not isteğe bağlı ve yalnızca denetim kaydına gider. Ret ve kaldırma onaylıdır; kaldırmanın fotoğraf ve telefonu sildiği yazılır.
- **Telefon maskeli** gösterilir (son 2 hane), görevli "Telefonu göster" derse açılır (§10.2 kişisel veri asgarisi). Fotoğraflar API'nin kısa ömürlü imzalı adresi; yoksa metin.
- API'de gördüğüm eksik (uydurulmadı): admin liste sorgusu `neighborhoodId` parametresini kabul ediyor ama servis bu süzgeci uygulamıyor; panel mahalle süzgeci göstermiyor. Bildirim gönderen vatandaşın kimliği bilerek dönmüyor.

### K-144 — Panel kütüphane etkinlikleri ekranı ✅
- Kütüphane sekmelerine **Etkinlikler** eklendi (`/library/events?unit=`, `/library/events/{id}?unit=`; LIBRARY_STAFF kendi biriminde, ADMIN, SUPER_ADMIN — API `LIBRARY_DESK`). Uçlar K-037 (dal `feat/library-events`, `feat/api-panel-gaps` içinde de var).
- Liste API'nin verdiği gibi (son 30 gün + ileri, başlangıca göre). Kartta durum **yazıyla**: kayıt açık / henüz açılmadı / dolu (bekleme listesi de dolu) / sürüyor / sona erdi / iptal; kontenjan, boş yer ve bekleme listesi sayısı.
- Yeni etkinlik formu API sınırlarını önceden denetler: ad 3-120, başlangıç ileride, bitiş sonra, en çok 12 saat, kontenjan 1-2000, bekleme 0-500 (boşsa API varsayılanı 10), kayıt başı 1-6 yer, kayıt açılışı başlangıçtan önce. Saatler Türkiye saatiyle (`+03:00`).
- **Düzenleme yalnızca ad/açıklama/yer/kimler için/kontenjan/bekleme listesi** (API `UpdateLibraryEventDto`); gün ve saat değişmez, ekran bunu söyler (gerekirse iptal + yeni etkinlik). Kontenjan verilmiş yerin altına inemez (önce panel, sonra API `LIBRARY_EVENT_CAPACITY_TOO_LOW`).
- İptal nedeni zorunlu (3-300), onaylıdır; başarıda API'nin `notified` sayısı gösterilir ("N kişiye bildirim gönderildi").
- **Kapıda giriş:** bilet karekodu (`KESTELIM:LEV:1:…`) olduğu gibi gider; söylenen 6 karakterlik kod bu etkinliğin kayıtlı biletiyle eşlenir. Bekleme listesindeki, zaten giriş yapmış ya da başka tür karekod (masa/randevu) gönderilmeden Türkçe açıklanır. Pencere (−30 dk … bitiş) API'de.
- Katılımcı listesi yalnızca ad + yer sayısı + kod (API telefon vermiyor, §10.1). Sayılar **yer** ve **kişi** ayrı yazılır (bir kayıt 6 yere kadar tutabilir).
- API'de eksik (uydurulmadı): personel için **tek etkinlik okuma ucu yok** — ayrıntı sayfası birim listesinden bulur, 30 günden eski etkinlik açılamaz; "gelmedi" elle işaretleme ucu yok (iş zamanlayıcısı yapıyor); etkinlik saatini değiştirme ucu yok.

### K-145 — Panel bildirim merkezi ekranı ✅
- `/notifications` (liste + "Yeni bildirim hazırla") ve `/notifications/{id}` (gönderim raporu + durdur). Menüde "İşler" grubunda; roller API `CAMPAIGN_ROLES` ile aynı: UNIT_MANAGER, CONTENT_EDITOR, ADMIN, SUPER_ADMIN. Uçlar K-036 (dal `feat/push-campaigns`, `feat/api-panel-gaps` içinde).
- Seçenekler rolden türer (API `canSend` / `validateTarget` ile aynı): içerik editörü **tüm ilçe / mahalleler**; birim müdürü yalnızca **kendi biriminde randevusu olanlar** (gün aralığı, en çok 31 gün, İstanbul günü başından ertesi gün başına); yönetici üçü birden. **Acil uyarı** (vatandaşın ayarlarını aşar) yalnız yöneticiye görünür ve seçilince uyarı kutusu çıkar; "Randevu bilgisi" yalnız randevu kitlesine.
- **Önce erişim hesabı, sonra gönder:** "Gönder/Zamanla" düğmesi, o anki alıcı seçimi için `/preview` alınmadan çıkmaz; seçim değişirse sayı "eski" sayılır ve düğme gizlenir. Onay sorusu ulaşılacak kişi sayısını (kitle − kapatan − cihazsız) tekrar eder. Bildirim geri alınamaz; zamanlanmış/gönderilmekte olan durdurulabilir.
- Başlık 3-65, metin 3-240 karakter, sayaçla (kilit ekranı sınırı); kişisel bilgi yazılmaması ipucunda. Zamanlama Türkiye saatiyle, en çok 30 gün ileri. Dokununca açılacak ekran isteğe bağlı (API `PUSH_LINK_TYPES`); `linkId` (belirli bir duyuru) şimdilik seçilmiyor.
- **"Seçilen kişiler" (USERS) kitlesi sunulmadı:** API'de var (yalnız yönetici) ama panelde vatandaş arama ucu yok; hesap kimliklerini elle yazmak hataya açık. Gerekirse vatandaş arama ucu + seçici ayrı dilim.
- Rapor alanları API'nin `report` nesnesi: kitledeki kişi, kapatan, cihazsız, hedeflenen cihaz, iletildi, geçersiz cihaz, 500'lük parça, deneme, son hata. Gönderim başlamadan "rapor gönderim başlayınca dolar" yazar.
- API'de eksik (uydurulmadı): kampanyayı oluşturanın adı dönmüyor (yalnız `createdById`), mahalle adları dönmüyor (sayı gösteriliyor).
### K-129 — Kapsam raporuna göre test boşlukları ✅
CLAUDE.md §0.5, §14. Dal `feat/api-faz5-test-gaps`. Ölçüm: `npx jest --coverage` (gerçek PostgreSQL ile, `TEST_DATABASE_URL`). Başlangıç: satır %95,6, dal %81,7, fonksiyon %90,0 (generated hariç). Hedef sayı değil, **kritik modüllerdeki test edilmemiş yollar**: yetki, oturum, birim kapsamı, zamanlanmış işler.
- **Eklenen testler:** personel parola sıfırlama (eski parola geçersiz, yeni bir kez, oturumlar biter, kilit kalkar, parola denetim kaydına yazılmaz), kilit açma (423 → 200; ADMIN, ADMIN'in kilidini açamaz), birim ataması (oturum iptal etmez, bilinmeyen birim 404, ADMIN ADMIN atayamaz), denetim kaydı süzgeçleri; kütüphane kuralları okuma/doğrulama, masa listesinin birim kapsamı, toplu masa ekleme "hepsi ya da hiçbiri", **başka kütüphanenin masasını düzenleme 404 (IDOR)**; birim düzenleme (yalnız yönetici, kaynak tarihi), başka birimin hizmeti/şablonu/slot üretimi 404, hizmet kural ve ad çakışması; **gece slot üretim işi** (yalnız aktif + randevulu hizmetler ve aktif birimler, ufuk, hizmete ve birime özel kapanışlar, ikinci çalıştırmada çift kayıt yok).
- **Bulunan hatalar:** (1) masa adını aynı kütüphanedeki başka masanın adına değiştirmek **500** veriyordu (UNIQUE ihlali yakalanmıyordu) → 409 `UNIT_NAME_TAKEN` (toplu eklemeyle aynı kod; mesaj genel "Bu adla bir kayıt zaten var"). (2) Randevu ve şikayet dışa aktarma uçları (`@Res()`) dosyayı **denetim kaydı yazılmadan önce** gönderiyordu; yük altında test sayımı yarışa giriyordu, süreç o anda çökse dışa aktarma kayıtsız kalırdı. Artık dosya `StreamableFile` olarak döndürülüyor (`common/download.ts`), yanıt denetim kaydından sonra çıkıyor. Sözleşme (OpenAPI) değişmedi.
- **Kararsız test:** fotoğraf yarışması sıralama testi eşzamanlı oy yarışının sonucunu sabit sanıyordu (K-127 dalındaki düzeltme buraya da alındı).
- **Bilinçli olarak eklenmeyen:** log-only bildirici sınıfları, DTO dalları (class-validator dekoratörleri) — davranış değil.


### K-146 — Panel raporlar ve memnuniyet ekranı ✅
- `/reports` ("İşler" grubunda "Raporlar"; UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN — API `REPORT_ROLES`). Uçlar K-038 `GET /admin/appointment-reports/summary`, `export.csv`, `export.xlsx` (dal `feat/appointment-reports`, `feat/api-panel-gaps` içinde).
- Dönem: hafta (Pzt–Paz) / ay / tarih aralığı (en çok 366 gün, API kuralı). Geçersiz aralık API hatası yerine "bu hafta gösteriliyor" uyarısıyla düşer; hafta/ayda önceki/sonraki dönem bağlantısı. Birden çok birimi olan için birim seçici (API kapsam dışı birime 404 verir).
- Gösterilen: toplam/gerçekleşen/gelmedi/bekleyen/vatandaş iptali/birim iptali, doluluk ve gelmeme oranı (tanımları yazıyla), kanal (uygulama/telefon/yüz yüze), birim ve hizmet tabloları, **en yoğun 5 saat** (randevu + kütüphane), günler, kütüphane kullanımı (saat, gelmeme). Tüm sayılar tablo/metin; çubuk yalnızca süs (`aria-hidden`). Excel ve CSV indirmeleri panel köprüsünden (`/bff/api`) geçer; API indirmeyi denetim kaydına yazar.
- **Memnuniyet:** API'de yalnızca şikayet/talep için var (`complaint-reports/summary.satisfaction`, K-047). Şikayet modülünü görebilen roller (UNIT_MANAGER, ADMIN, SUPER_ADMIN) için aynı tarih aralığında ortalama + yıldız dağılımı (sayı ve yüzde yazıyla) ve şikayet raporuna bağlantı; kütüphane görevlisine bu istek hiç atılmaz.
- API'de eksik (uydurulmadı, `TODO` olarak bırakıldı): randevu/kütüphane hizmeti için memnuniyet puanı toplanmıyor; memnuniyetin **birim/kategori kırılımı** ve dönemler arası **eğilim** ucu yok; uygulama geri bildirimi/puanı (§6.7) için uç yok; mahalle ısı haritası için koordinatlı dağılım ucu yok. STAFF rolü randevu raporunu API'de göremiyor (REPORT_ROLES), menüde de yok.

### K-147 — Panel pazar kuralı / pazar istisnası / çöp günü düzenleme ✅
- K-140 ve K-142'de "ekle + sil" olarak bırakılan üç kayıt artık **yerinde düzenlenir**: pazar haftalık kuralı (`PATCH /admin/market-schedules/{id}`), pazar günlük değişikliği (`PATCH /admin/market-exceptions/{id}`), çöp toplama haftalık günü (`PATCH /admin/waste-schedules/{id}`).
- Her satırda "Düzenle" düğmesi (ekran okuyucu için satırı adlandıran etiketle, ör. "Düzenle: Salı 08:00–18:00"); aynı anda tek satır düzenlenir, form ekleme formuyla aynı denetimleri yapar ve mevcut değerlerle dolu gelir. Vazgeç düğmesi formu kapatır.
- Pazar değişikliğinin türü değişince (ör. iptal → saat değişikliği) diğer türün alanları API'de temizlenir (`checkException`); panel yalnızca seçili türün alanlarını gönderir. Çakışma (`MARKET_RULE_EXISTS`, `MARKET_EXCEPTION_EXISTS`) ekleme gibi Türkçe gösterilir.
- Çöp gününde kaynak ve kontrol günü formda kalır (zorunlu, §0.2); "yeniden doğruladıysanız kontrol gününü güncelleyin" ipucu var.
- API'de eksik (uydurulmadı): **çöp toplama günlük istisnası için PATCH yok** (yalnızca ekle/sil); ekranda "yanlış girileni silip yeniden ekleyin" yazıyor.
### K-110 — Yenileme jetonu satırlarının saklanması ✅
CLAUDE.md §5.3, §10.1, §11. Dal `feat/api-faz5-token-retention`. (API K aralığı K-127…K-129 doldu; taşma aralığından.)
- **Sorun:** `refresh_tokens` her yenilemede bir satır büyüyor (döndürme), süresi dolan ve iptal edilen satırlar hiç silinmiyordu. Özet kişisel veri sayılmasa da satır kullanıcı ve cihaz bağı taşır (saklama politikası taslağı §5) ve tablo sınırsız büyür (25 bin aylık aktif × günlük yenileme ≈ ayda yüz binlerce satır).
- **Kural:** satır, **süresi dolduktan 30 gün sonra** saatlik `retention` işiyle silinir (`refreshTokenPurgeAfterDays`). Süre dolar dolmaz silinmez: daha önce döndürülmüş bir jetonun yeniden sunulması çalınma işaretidir ve tüm aileyi iptal eder (K-008); bu kontrol satıra ihtiyaç duyar. 30 günlük ek süre içinde eski jetonla deneme yine aileyi iptal eder; sonrasında jeton yalnızca "bilinmeyen" (401) olur — erişim hiçbir durumda verilmez. Personel jetonları (12 saat) aynı kuralla silinir.
- **Uygulama:** `expires_at` dizini (migration `20261218160000_refresh_token_expiry_index`); `DELETE … WHERE id IN (SELECT … LIMIT 5000)` döngüsü — büyük birikimde bile kısa kilitler. İş idempotent; çoklu kopyada iş kilidi zaten tek koşucuya izin verir (K-054).
- **Test:** 31 gün önce dolmuş satır silinir, 29 gün önce dolmuş kalır ve onunla deneme aileyi iptal eder (canlı oturum da düşer), canlı oturum etkilenmez; parçalı silme 3'lük partilerle 7 satırı bitirir.


### K-148 — Panel erişilebilirlik ve klavye denetimi (otomatik) ✅
- Yeni bağımlılık eklenmedi (axe yok): `e2e/a11y.ts` tarayıcıda çalışan statik denetim — `lang="tr"`, başlık (title), tek görünür h1, tek `<main>`, başlık seviyesi atlamaması, tekrarlanan id, etiketsiz form alanı, adsız düğme/bağlantı/`summary`, `alt`'sız görsel, `aria-describedby`/`aria-labelledby`/`label for` kırık başvuru, pozitif `tabindex`, başlıksız tablo, iç içe etkileşimli öğe, 44px altı düğme (§9). Ayrıca 25 Tab durağında görünür odak göstergesi (en az 2px outline ya da gölge).
- `e2e/a11y.e2e.ts` ADMIN olarak menüdeki **tüm ekranları** + alt ekranları (randevu ayarları, telefonla randevu, vatandaş adına kayıt, şikayet raporu/şablonları, kütüphane salon/kurallar, yeni personel) ve oturumsuz giriş sayfasını gezer; "İçeriğe geç" ilk Tab durağıdır ve odağı `<main>`'e taşır; açılır form kutuları klavyeyle (Enter) açılır.
- Bulunup düzeltilenler: (1) açılır kutu başlıklarında (`summary`) odak halkası yoktu → genel `:focus-visible` kuralına eklendi; (2) tarih/saat alanlarında odak iç parçada kaldığı için halka görünmüyordu → `:focus-within` kuralı; (3) içerik listelerinde kart başlıkları h1'den h3'e atlıyordu → kart başlıkları h2, alt başlıklar h3; (4) yeni personel formunda hata yokken `aria-describedby` var olmayan `units-error`'ı gösteriyordu.
- Sınır: otomatik denetim renk kontrastını ölçmez (o `src/theme/contrast.test.ts`'te) ve gerçek ekran okuyucu (NVDA/VoiceOver) denemesinin yerini tutmaz; elle denetim belediye pilotunda yapılacak.
- Yeni ekran dalları (K-143…K-147) birleşince ekranları `PAGES` listesine otomatik girer (menüden okunur); alt sayfaları `EXTRA`'ya eklenmeli.

### K-111 — Sık sorguların EXPLAIN incelemesi ve dizinler ✅
CLAUDE.md §11. Dal `feat/api-faz5-query-indexes`. Ölçümler ve yöntem: `docs/SORGU-INCELEMESI.md`; veri betiği `infra/perf/seed-volume.sql`.
- **Yaklaşım:** tahmin değil ölçüm. Bir yıllık hacimde sentetik veri, API'nin ürettiği gerçek SQL (`pg_stat_statements`), gerçek parametreli planlar (`auto_explain`). Dizin yalnız ölçülen kazançla ve planda kullanıldığı görülünce eklendi.
- **Eklenen:** `complaints_title_trgm_idx` (GIN/pg_trgm; gelen kutusu araması 24,7→0,15 ms), `complaints (sla_due_at, id)`, `complaints (created_at)`, kısmi `complaints (resolved_at) WHERE satisfaction_score IS NOT NULL` (yalnız migration; Prisma kısmi dizinleri modellemez ve yok sayar), `appointments (slot_id, status)` (eski `(slot_id)` yerine). Kod: birim günlük listesi slotları birimin hizmetleriyle sınırlar (10→0,76 ms).
- **`pg_trgm`:** güvenilir eklenti, veritabanı sahibi oluşturur; barındırma seçiminde kontrol edilecek. Alternatif (arama yalnız takip no'ya indirgemek) personelin "başlıkta 'çukur' geçenler" ihtiyacını karşılamazdı.
- **Dokunulmayan:** aylık randevu raporu (~60 ms; doğru plan, ileride ön toplama), küçük tablolardaki aramalar.
- **Test:** `src/prisma/query-indexes.int.spec.ts` dizinlerin varlığını ve sorgu biçimlerine hizmet edebildiğini (`enable_seqscan=off`) denetler; günlük liste davranışı mevcut panel testleriyle korunuyor.


### K-112 — Gözlemlenebilirlik: sağlık, boşaltma, iş ölçüleri, alarmlar ✅
CLAUDE.md §11. Dal `feat/api-faz5-observability`. Belge: `docs/IZLEME.md`; kurallar `infra/monitoring/alerts.yml`.
- **Hazırlık (`/health/ready`):** yalnız veritabanı (2 sn zaman aşımı) ve kapanış durumu 503'e götürür. Redis ve zamanlayıcı bilgi olarak raporlanır; ikisinin de geri çekilme yolu var, Redis kesintisinde tüm kopyaları trafikten çıkarmak kesintiyi büyütürdü. Canlılık (`/health`) bağımlılığa bakmaz; sürüm ve çalışma süresi eklendi.
- **Zarif kapanış:** SIGTERM/SIGINT'te `SHUTDOWN_DRAIN_SECONDS` boyunca hazırlık 503 `draining`, istekler karşılanmaya devam eder, sonra `app.close()`. Nest'in `enableShutdownHooks()`'u kaldırıldı: hemen kapatıyordu ve Prisma bağlantısı `onModuleDestroy`'da kesildiği için bir kapanış kancası içinde boşaltma yapılamazdı. Gerçek süreçte denendi (çıkış kodu 0).
- **Ölçüler:** `kestelim_job_runs_total{job,outcome}`, `kestelim_job_duration_seconds`, `kestelim_job_last_success_timestamp_seconds`, `kestelim_data_source_last_{success,run}_timestamp_seconds{source}` (`data_source_runs`'tan, 30 sn önbellek, her kopyada aynı değer), `kestelim_build_info{version}` (`APP_VERSION`). Etiketlerde kişisel veri yok (test, artık yalnız etiketleri denetliyor: sayısal değerler tesadüfen "0532" içerebiliyordu).
- **Loglar:** erişim satırına `actor` (`citizen|staff|anonymous`, kimlik değil) ve `bytes`; 5xx satırları `warn`. İş hataları yapılandırılmış nesne.
- **Alarmlar:** 8 kural (kopya düştü, hazır kopya yok, 5xx > %0,5, rota p95 > 400 ms, veri kaynağı 20 saattir başarısız, iş tekrar tekrar başarısız, KVKK saklama işi 3 saattir çalışmıyor, karışık sürüm). YAML doğrulandı; `promtool` bu ortamda yok, denetlenmedi.
- **Test düzeltmesi:** erişim logu testi ayrı dosyaya alındı. Aynı spec dosyasındaki ikinci uygulama, `ConfigModule` ilk ortamı önbelleğe aldığı için silinmiş ilk veritabanına bağlanıyordu (eski test durumu denetlemediği için 500 fark edilmemişti).


### K-113 — Yedek kapsamı, geri yükleme düzeltmesi, fotoğraf denetimi ✅
CLAUDE.md §10.2, §11. Dal `feat/api-faz5-backup-drill`. Belge: `docs/YEDEK-TATBIKAT.md`.
- **Tatbikat gerçekçi hacimde:** bir yıllık sentetik veri (1,76 milyon satır, 515 MB) — yedek 8 sn, geri yükleme 8 sn, tablolar birebir.
- **Bulunan hata:** kaynakta süper kullanıcı gerektiren bir eklenti (`pg_stat_statements`, K-111'de üretim için önerildi) varken, süper kullanıcı olmayan rolle geri yükleme tek işlem içinde **tamamen** başarısız oluyordu. `restore.sh` artık içindekiler listesinden `RESTORE_SKIP_EXTENSIONS` (varsayılan `pg_stat_statements`) eklentilerini çıkarır; zorunlu `pg_trgm`'in atlanması reddedilir (çıkış 5). Döküm diske açılmaz: şifre iki kez açılır (liste, veri). İçindekiler okunurken `age`'in SIGPIPE'ı `pipefail` ile betiği sessizce durduruyordu; düzeltildi. Öz test 10 → 13 kontrol.
- **Fotoğraflar:** veritabanı yedeği fotoğrafları kapsamıyordu. Karar: ayrı döküm yerine kovada sürümleme + yurt içi ikinci konuma çoğaltma, eski sürümler 30 gün (barındırma ile `TODO`). Geri yüklemeden sonra `npm run media:verify` veritabanının işaret ettiği her dosyanın depoda olduğunu denetler (salt okunur; virüslü işaretlenenler hariç; `ObjectStorage.exists`, S3'te `HeadObject`). S3 yolu MinIO bu ortamda olmadığı için yalnız bellek içi depoyla sınandı.
- **Açık KVKK riski:** yedekten sonra hesabını silenler geri yüklemede yeniden etkin olur (silme kaydı aynı veritabanında) → K-114.

### K-114 — KVKK silme günlüğü ve geri yükleme sonrası yeniden uygulama ✅
CLAUDE.md §10.1 ("Hesabımı sil"), §11 (yedekten dönme). Dal `feat/api-faz5-deletion-journal` (`feat/api-faz5-backup-drill` üstünde: `ObjectStorage`'a oradaki `exists` ile yan yana `list` eklendi). Kod: `apps/api/src/account/deletion-journal.service.ts`.
- **Sorun:** eski bir yedekten dönülünce, yedekten sonra hesabını silen kişinin hesabı yeniden etkin olur; silme denetim kaydı da aynı veritabanında olduğu için kimin sildiği bilinemez. KVKK açısından silme talebi sessizce geri alınmış olur.
- **Çözüm:** her silme ayrıca nesne deposuna yazılır: anahtar `kvkk/deleted-accounts/<silme zamanı ISO>_<kullanıcı uuid>`, gövde boş — telefon, ad yok (uuid takma addır, veritabanı olmadan kimseyi göstermez). Nesne deposu veritabanından ayrı yedeklenir (sürümleme + çoğaltma, K-113).
- **Yazma:** silme anında denenir, başarısız olursa silmeyi bozmaz; saatlik `deletion-journal` işi son 40 günün silmelerinden eksik olanı yazar ve 40 günden eskileri siler (en eski yedek 30 gün + pay). Depo kapalıysa (geliştirme) iş "storage-unavailable" döner.
- **Yeniden uygulama:** `npm run kvkk:replay-deletions` — geri yüklemeden sonra, API trafiğe açılmadan önce. Günlükteki her hesap geri yüklenen veritabanında `ACTIVE` ise, **özgün silme zamanıyla** silinir (aynı `markDeleted`: oturumlar iptal, cihazlar, gelecek randevu/rezervasyon/kayıt iptal, ilanlar ve yarışma gönderileri kalkar), denetim `ACCOUNT_DELETION_REPLAYED` (aktör sistem). Özgün zaman, 30 günlük anonimleştirmenin kişinin talebinden itibaren işlemesini sağlar. Veritabanında olmayan (yedekten sonra açılmış) hesaplar atlanır; komut idempotent.
- **Test:** silme → günlük girdisi; "eski yedek" (hesap yeniden etkin + canlı oturum) → yeniden uygulama hesabı siler, oturumu bitirir, `/me` 401; depolama hatasında silme yine 204 ve saatlik iş eksik girdiyi yazar, 41 günlük girdiyi siler.
- **Kalan:** üretim kovasında `kvkk/` önekinin erişimi yalnız API kimliğine açık olmalı (barındırma ile).


### K-115 — Ziyaret memnuniyeti ve memnuniyet eğilimi ✅
CLAUDE.md §1 ("Belediye ikna olsun: memnuniyet"), §8.1 (raporlar). Panel ajanının eksik listesi (`feat/admin-reports`: "randevu/kütüphane memnuniyeti toplanmıyor; birim/kategori kırılımı ve eğilim ucu yok"). Dal `feat/api-faz5-satisfaction-trend`. Kod: `apps/api/src/satisfaction`.
- **Toplama:** vatandaş tamamlanan randevuyu ya da kullanılmış kütüphane bloğunu 1–5 puanlar. Yalnız sahibi, bitişten sonra 14 gün içinde, bir kez (koşullu UPDATE; üç eşzamanlı dokunuşta tek kayıt). Gelmedi/iptal/gelecek ziyaret puanlanamaz. **Yorum alanı yok:** serbest metin kişisel veri içerebilir, moderasyon ve saklama ister; şikayetin zaten denetlenen kendi notu var. Hatırlatma push'u bu dalda yok (mobil + bildirim metni ayrı iş).
- **Eğilim ucu:** son N hafta/ay (İstanbul takvimi), şikayet (kapanış zamanına göre), randevu ve kütüphane (puan zamanına göre) için `{count, avg}`; tüm pencere için birim ve şikayet kategorisi kırılımı. Tek sorgu her kaynak için (`width_bucket` ile dönem ataması). Birim kapsamı mevcut kurallarla (`unitFilter`); `STAFF` göremez (randevu raporlarıyla aynı roller).
- **Gizlilik:** yanıt kişiye bağlanmaz (yalnız sayılar). Az sayıda puanlı birimde ortalama tek kişiyi yansıtabilir; panel `count` göstermelidir (5'ten azsa "az veri" uyarısı panelin işi).
- **KVKK:** "Verilerimi indir" puanları içerir; anonimleştirmede puan kalır (kişiye bağ hesap satırı üzerinden kopar).
- **Kalan:** mobilde puan ekranı ve hatırlatma, uygulama geri bildirimi (§6.7) ayrı.

### K-116 — Çöp toplama istisnasını düzeltme (PATCH) ✅
Panel ajanının eksik listesi (`feat/admin-schedule-edit`: "çöp toplama günlük istisnası için PATCH yok; yanlış girileni silip yeniden ekleyin"). Dal `feat/api-faz5-waste-exception-patch`. K-085'in uzantısı.
- Silip yeniden eklemek, denetim kaydında "silindi + yeni kayıt" iki ayrı olay bırakıyor ve iki adım arasında vatandaş takvimi yanlış/boş görünüyordu. PATCH tek işlemde düzeltir.
- Kurallar oluşturmayla **aynı** fonksiyondan geçer (`checkException`): tarih penceresi (−31…+366 gün), `MOVED` için ±14 gün hedef, `CANCELLED`'da hedef yok. Birleşen kayıt denetlenir: `CANCELLED`'a çevirince hedef gün kendiliğinden düşer; `MOVED` iken yalnız gerekçe değişirse hedef korunur.
- Aynı mahalle+tür+gün için başka istisna varsa 409 (kaydın kendisi hariç). Denetim kaydı yalnız değişen alanları yazar; değişiklik yoksa yazmaz.


### K-117 — Kütüphane etkinliği: personel için tek okuma ucu ✅
Panel ajanının eksik listesi (`feat/admin-library-events`: "tek etkinlik okuma ucu yok — ayrıntı sayfası birim listesinden bulur, 30 günden eski etkinlik açılamaz"). Dal `feat/api-faz5-library-event-detail`. K-037'nin uzantısı.
- `GET /admin/library/events/{id}`: liste ucuyla aynı etkinlik görünümü + durum, iptal gerekçesi, zaman damgaları ve **duruma göre** kayıt/koltuk sayıları (geçmiş etkinliğin raporu için: kaç kişi geldi, kaç kişi gelmedi). Yaş sınırı yok; liste 30 günde kesildiği için geçmiş etkinlik artık kimliğiyle açılır.
- Kişi bilgisi bu uçta yok (ad listesi ayrı `…/registrations` ucunda, aynı yetkiyle). Birim kapsamı mevcut kuralla (`assertUnitAccess`), başka kütüphane 404.
- "Gelmedi" elle işaretleme ve etkinlik saatini değiştirme bu dalda yok: ilki zamanlayıcının işi (K-037), ikincisi kayıtlı kişilere bildirim gerektiren ayrı bir karar.


### K-118 — Kayıp/bulunan panel listesi: mahalle süzgeci ✅
Panel ajanının bulgusu (`feat/admin-lost-found`: "admin liste sorgusu `neighborhoodId` parametresini kabul ediyor ama servis bu süzgeci uygulamıyor"). Dal `feat/api-faz5-lost-found-hood-filter`.
- Panel sorgu DTO'su vatandaş listesinin DTO'sundan türediği için parametre doğrulanıp kabul ediliyor, serviste ise hiç kullanılmıyordu: personel "Mahalle A" seçince **tüm** ilanları görüyordu (sessiz yanlış sonuç, hatadan kötü). Artık uygulanıyor; test düzeltme olmadan düştüğü doğrulanarak yazıldı.

### K-119 — Panelde vatandaş arama ucu yapılmadı ✅
Panel ajanının notu (`feat/admin-notifications`: "Seçilen kişiler (USERS) kitlesi için vatandaş arama ucu yok"). Karar: **yapılmadı**, yalnız gerekçe yazıldı.
- **Amaç sınırlaması (KVKK m.4/2-c, "belirli, açık ve meşru amaç"):** ad/telefon/mahalleyle serbest vatandaş araması, personelin herhangi bir vatandaşın varlığını ve iletişim bilgisini işinden bağımsız sorgulamasını sağlar. Bugün personel bir vatandaşı yalnız bir **iş kaydı** üzerinden görür (randevu, şikayet, kayıp ilanı) ve birim kapsamıyla sınırlıdır (K-026, IDOR envanteri K-100). Arama ucu bu sınırı kaldırır; hangi birimin hangi vatandaşı neden aradığı denetim kaydıyla bile sonradan ancak açıklanabilir.
- **Veri minimizasyonu ve risk:** tek bir çalınmış personel oturumu, arama ucuyla vatandaş rehberini sayfa sayfa çekebilir (numaralandırma). Hız sınırı bunu yavaşlatır ama ortadan kaldırmaz.
- **İhtiyaç zaten karşılanıyor:** kişi hedefli bildirimin gerçek kullanımları (randevusu iptal edilenler, şikayet sahibi, etkinliğe kayıtlılar) **bağlamdan** hedeflenir: `APPOINTMENT_HOLDERS` kitlesi ve şikayet/etkinlik bildirimleri zaten var (K-036, K-082, K-037). `USERS` kitlesi (kimlik listesiyle, yalnız yönetici) bu bağlamlardan seçilmiş kimliklerle kullanılır; panel kimlikleri bu ekranlardan taşımalıdır, elle yazdırmamalıdır.
- **İleride gerekirse:** belediyenin hukukçusu belirli bir amaç tanımlarsa (ör. çağrı merkezinde arayan kişinin kaydını bulmak) dar bir uç: yalnız **tam telefon numarasıyla** tek eşleşme, gerekçe alanı zorunlu, sonuçta yalnız kimlik + ad, her sorgu denetim kaydına, rol `ADMIN` ya da yeni bir çağrı merkezi rolü, düşük hız sınırı. Telefonla randevu/şikayet girişi zaten numarayla eşleşip kişiyi buluyor/oluşturuyor (K-032, K-048), bu yüzden çağrı merkezi akışı bugün de çalışıyor. Açık Sorular'a eklendi.


### K-149 — Panel durum taraması: boş, hata, bağlantı kopması, bulunamadı ✅
- `e2e/states.e2e.ts` ADMIN olarak menüdeki tüm ekranları + alt ekranları dört durumda gezer: **boş** (veri yok: tek h1, hata kutusu yok, liste ekranları "kayıt yok"u `role=status` ile söyler),
  **API hatası** (her okuma 500), **bağlantı kopması** (sahte API soketi keser → `API_UNREACHABLE`) ve **bulunamadı** (bilinmeyen personel/şikayet/hizmet kimliği, olmayan sayfa).
  Hata durumlarında: Türkçe `role=alert` kutusu, başlık ve menü yerinde, hata sayfasına (error.tsx) düşmez, ekranda ham kod (`INTERNAL_ERROR`, `HTTP_500`) görünmez; bağlantı kopması genel hata gibi değil
  "Sunucuya ulaşılamıyor" diye anlatılır. Sahte API'ye `failGets` (yol deseni + `error`/`drop`) eklendi; oturum uçları etkilenmez.
- Bulunup düzeltilenler: (1) birim/hizmet/kategori/mahalle/şablon listesi okunamayınca ekranlar **sessizce boş liste** gösteriyordu (personel "hiç yok" sanabilirdi) → yükleyiciler `{ items, ok }`
  döndürür, ekran `PartialDataNotice` uyarısını gösterir (randevu masası, randevu ayarları, telefonla randevu, şikayet listesi/kaydı, vatandaş adına kayıt, yanıt şablonları, yeni/düzenlenen personel);
  (2) telefonla randevu, kütüphane salon/kurallar ekranlarında birim yokken ya da okunamazken **h1 yoktu**; telefonla randevu birim listesi okunamayınca "kapsamınızda birim yok" diyordu;
  (3) hizmet ekranı her hatada "hizmet bulunamadı" diyordu → yalnız 404/400'de, diğerlerinde gerçek hata; (4) personel düzenleme ekranı hata verince başlık ve geri bağlantısı kayboluyordu;
  (5) "birim listesi alınamadı" kutuları ve şikayet listesindeki "kayıt yok" ekran okuyucuya duyurulmuyordu (`role=alert` / `role=status` eklendi).
- Yetkisiz durum bu taramada değil: rol × ekran matrisi ayrı dalda (`feat/admin-role-matrix`).
- Yeni ekran dalları (K-143…K-147) birleşince menüdeki ekranlar taramaya kendiliğinden girer; alt sayfaları `EXTRA`'ya, liste olmayanlar `NOT_A_LIST`'e eklenmeli.

### K-160 — Panel memnuniyet eğilimi ekranı ✅
API K-115 `GET /admin/satisfaction/trend` (dal `feat/api-faz5-satisfaction-trend`). Panel dalı `feat/admin-satisfaction-trend` (`feat/admin-a11y-audit` üstüne `feat/admin-reports` birleştirildi; raporlar ekranı o dalda).
- **Yer:** ayrı alt sayfa `/reports/satisfaction`; raporlar ekranında "Memnuniyet eğilimi" bölümü bağlantı verir (seçili birimi taşır). K-146'daki "randevu/kütüphane memnuniyeti API'de yok" notu kaldırıldı. Menüye ayrı satır eklenmedi: yetki raporlarla aynı (API `REPORT_ROLES`: UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN).
- **Denetimler:** dönem türü hafta/ay, dönem sayısı (4/6/8/12/24; API 1–24), birden çok birimi olana birim seçici. Geçersiz değer API varsayılanına (ay, 6) düşer.
- **Gösterilen:** tüm pencere için üç kaynak (şikayet/talep, randevu, kütüphane) ortalaması — dönem ortalamalarının puan sayısıyla ağırlıklı ortalaması, panelde hesaplanır; dönem tablosu; çizgi grafik; birim ve şikayet kategorisi kırılımı (API tüm pencere için verir). Her ortalamanın yanında puan sayısı.
- **Az veri:** API notu gereği 1–4 puana dayanan her ortalama "az veri" diye yazılır ve sayfada uyarı çıkar (bir iki kişinin görüşü). Eşik `FEW_RATINGS = 5`.
- **Grafik:** dekoratif SVG (`aria-hidden`); sayıların tamamı altındaki tabloda. Puanı olmayan dönemde çizgi kesilir (ara değer uydurulmaz). Kimlik yalnız renkle değil: işaret şekli (daire/kare/üçgen) + açıklama. Renkler yeni `--kt-chart-1…3` belirteçleri: açık temada mavi/turuncu/yeşil-mavi (turuncu ve yeşil-mavi yüzeyde 3:1 için koyulaştırıldı), koyu temada ayrı adımlar; renk körlüğü ayrımı ölçüldü, yüzey kontrastı `src/theme/contrast.test.ts`'te. Fare için her noktada yerel ipucu (`<title>`).
- **Gizlilik:** ekran kişi göstermez; API görüntülemeyi denetim kaydına yazar.

### K-161 — Panel: çöp toplama istisnasını yerinde düzeltme ✅
API K-116 `PATCH /admin/waste-exceptions/{id}` (dal `feat/api-faz5-waste-exception-patch`). Panel dalı `feat/admin-waste-exception-edit` (`feat/admin-a11y-audit` üstüne `feat/admin-schedule-edit` birleştirildi; K-147'nin "PATCH yok, silip yeniden ekleyin" notu kalktı).
- Her istisna satırında "Düzenle" (erişilebilir adı tarih + mahalleyi söyler): ekleme formu kaydın değerleriyle açılır; "Değişikliği kaydet" PATCH gönderir, "Vazgeç" kapatır. Aynı anda tek kayıt düzenlenir (haftalık günlerle aynı durum).
- Gövde ekleme formuyla aynı alanlar ve aynı istemci denetimleri (tarih, `MOVED` için yeni tarih, en az 3 karakter neden). `CANCELLED` seçilince `movedTo` hiç gönderilmez; API hedef günü kendisi düşürür. Mahalle/tür boşsa `null` (tüm ilçe / tüm türler) açıkça gönderilir ki kapsam genişletilebilsin.
- Aynı gün/kapsamda başka istisna varsa API 409 `WASTE_EXCEPTION_EXISTS` → form içinde Türkçe hata; kayıt değişmez. Hata metni artık "düzenleyin ya da silin" der.
- Neden: silip eklemek denetim kaydında iki olay bırakıyor ve arada vatandaş takvimini yanlış/boş gösteriyordu (K-116).

### K-162 — Panel: kütüphane etkinlik ayrıntısı tek okuma ucundan ✅
API K-117 `GET /admin/library/events/{id}` (dal `feat/api-faz5-library-event-detail`). Panel dalı `feat/admin-library-event-detail` (`feat/admin-a11y-audit` üstüne `feat/admin-library-events` birleştirildi).
- `/library/events/{id}` artık etkinliği birim listesinden aramıyor (K-144'teki geçici çözüm): tek uçtan okur. Liste 30 gün geriye gittiği için eski etkinlik önceden "bulunamadı" görünüyordu; artık bağlantısıyla açılır. Liste altında bunu söyleyen not var.
- Kütüphane sekmeleri ve "Etkinliklere dön" bağlantısı etkinliğin **kendi** birimini izler (`?unit=` gerekmez). API 404 (silinmiş ya da başka kütüphanenin) → "Etkinlik bulunamadı"; başka hata → Türkçe hata kutusu, sekmeler yerinde.
- Yeni "Kayıt sayıları" bölümü: `registrationsByStatus` sabit okuma sırasıyla (Kayıtlı, Geldi, Gelmedi, Bekleme, Sıra gelmedi, Vazgeçti, Etkinlik iptal), **kişi** ve **yer** ayrı sütun (bir kayıt birden çok yer tutar). Geldi/gelmedi varsa "gelme oranı" (gelen yer / gelen + gelmeyen yer); oluşturma ve son değişiklik zamanı. Bu uç kişi bilgisi içermez; katılımcı adları yine `…/registrations`'tan, aynı yetkiyle.
- "Gelmedi" elle işaretleme ve etkinlik saatini değiştirme yok (API K-117 kapsamı dışında bıraktı).

### K-163 — Panel: kayıp/bulunan listesinde mahalle süzgeci ✅
API K-118 (dal `feat/api-faz5-lost-found-hood-filter`): `GET /admin/lost-found?neighborhoodId=` önceden doğrulanıp yok sayılıyordu, artık uygulanıyor. Panel dalı `feat/admin-lost-found-hood-filter` (`feat/admin-a11y-audit` üstüne `feat/admin-lost-found` birleştirildi). K-143'te süzgeç bu yüzden konmamıştı.
- `/content/lost-found` formuna "Mahalle" seçici (`admin/neighborhoods` listesinden); adres çubuğunda `hood=`, sekme ve sayfa bağlantıları süzgeci korur. Açıkken "{mahalle} süzgeci açık: N ilan." satırı ve "Süzgeci kaldır" bağlantısı (`role=status`).
- İpucu: süzgeç yalnız mahalle seçilerek verilen ilanları gösterir; mahallesiz ilan (yalnız yer metni olan) bu süzgeçte görünmez — API'nin eşitlik süzgeci bu, panel bunu metinle söyler.
- Mahalle listesi alınamazsa seçici gizlenir, uyarı çıkar; liste ve diğer süzgeçler çalışır (yanlış süzgeç sessizce uygulanmaz).
- Sahte API (`e2e/fake-lost-found.ts`) artık süzgeci API gibi uygular.

### K-170 — Personel oturumu sertleştirmesi ✅
CLAUDE.md §5.3, §8.2, §10.2. Yetki matrisi gözden geçirmesinde (staff-auth + `AuthGuard`) bulunan üç açık. Dal `feat/api-faz5-staff-session-hardening`.
- **Erişim jetonu sıfırlamada hemen ölür.** Önceden parola değişimi, yönetici parola sıfırlaması ve 2FA sıfırlaması yalnızca yenileme jetonlarını iptal ediyordu; elde kalan erişim jetonu 15 dk daha geçerliydi. Artık `AuthGuard`, personel jetonunun `iat`'ını kimlik bilgisinin `password_changed_at`'ı ile karşılaştırır (zaten her istekte rol/durum için okunan kullanıcı satırına tek ilişki eklendi, ek sorgu yok). Üç işlem de bu alanı güncellediği için üçü de kapsanır. `iat` saniye çözünürlüklü olduğundan değişiklikle **aynı saniyede** verilmiş eski jeton geçer (≤1 sn pencere); kabul edildi, milisaniyelik özel talep eklemek jeton biçimini değiştirirdi. Vatandaş jetonları etkilenmez (K-034 "tüm cihazlardan çıkış" yalnızca yenileme jetonlarını iptal etmeye devam eder).
- **Geçici parola sunucuda zorunlu.** `mustChangePassword` yalnızca panelde (yönlendirme) uygulanıyordu; geçici parolayla alınmış jeton API'nin tüm uçlarını açıyordu. Artık bu durumdaki personel yalnızca `GET /admin/auth/me` ve `POST /admin/auth/password` uçlarına erişir; diğerleri `403 PASSWORD_CHANGE_REQUIRED`. Uç bazında `StaffAuth(roles, { allowPendingPasswordChange: true })` ile açılır. Panel zaten `me.mustChangePassword` görünce başka çağrı yapmadan yönlendirdiği için arayüz akışı değişmez; panelin hata eşlemesine bu kodun eklenmesi panel işi.
- **Kilit her gizli adımda.** 5 hatalı denemeden sonraki 15 dk kilit önceden yalnızca giriş ve TOTP doğrulamada kontrol ediliyordu. Şimdi TOTP kurulumu/etkinleştirme, parola değişimi ve kurtarma kodu yenileme de kilitliyken `423 STAFF_ACCOUNT_LOCKED` verir (çalınmış bir erişim jetonuyla parola ya da TOTP kodu sınırsız denenemez).
- **Gözden geçirilip değişmeyenler:** jeton kitlesi ayrımı (vatandaş ↔ personel), her istekte güncel rol/durum/birim (rolü düşürülen hemen düşer), birim kapsamı 404 (IDOR), rol tavanı (K-072), e-posta varlığını gizleyen sabit iş, TOTP tekrar kullanımı (atomik adım), kurtarma kodlarının HMAC'li saklanması. Testler: `auth.guard.spec.ts` (oturum durumu), `staff-auth.service.spec.ts` (kilit), `staff-auth.int.spec.ts` (gerçek PostgreSQL: sıfırlama → eski jeton 401, geçici parolayla yalnızca `me`/`password`).

### K-171 — HTTP politika denetimi ve hesap başına hız sınırı 🟡
CLAUDE.md §10.2, §11. Başlık/CORS/hız sınırı tutarlılık denetimi. Dal `feat/api-faz5-http-policy-audit`.
- **Denetim testi** (`src/common/http-policy.spec.ts`, K-100 yetki envanterinin eşi): rota tarayıcısı ortak yardımcıya taşındı
  (`src/testing/routes.ts`; `@Header` ve hız sınırı üst verisini de okur). Kurallar: (1) paylaşılan önbelleğe izin veren `Cache-Control`
  (`public`, `s-maxage`, `max-age>0`; `private`/`no-store` olmadan) **yalnızca girişsiz `GET`** uçlarında; (2) girişli uçlar kendi
  `Cache-Control`'ünü koyuyorsa `no-store` ya da `private`; (3) her vatandaş/girişsiz yazma ucu, onu neyin frenlediğiyle birlikte bir
  listede (liste eskirse test kırmızı); (4) hesap başına sınırlar yalnızca listelenen girişli uçlarda. Denetim anında ihlal **yoktu**;
  test bundan sonrası için kilit. Başlıklar (helmet/CSP/HSTS), CORS (birebir köken, kimlik bilgili) ve gövde sınırları zaten
  `app.setup.spec.ts`'de (K-101) test ediliyor; değişiklik gerekmedi.
- **Bulunan boşluklar ve kapatılması:** üç girişli uçta hiçbir fren yoktu: şikayete "ek bilgi" (her biri personel gelen kutusuna düşer),
  cihaz kaydı (her `installationId` yeni satır → toplu push'ta gereksiz hedef), "Verilerimi indir" (hesabın tüm tablolarını okuyan en ağır
  sorgu). `@UserRateLimit` (önleyici; `AuthGuard`'dan sonra çalışır) hesap kimliğiyle sayar, IP ile değil (CGNAT, K-125). Sayaç ortak
  `RateLimiter` (Redis; yoksa süreç içi). Sınır aşımında 429 `RATE_LIMITED`, `Retry-After` başlığı ve `details.retryAfterSeconds`.
- **Varsayım sayılar (🟡):** ek bilgi 20/saat, cihaz kaydı 30/saat, veri indirme 5/saat. Normal kullanımın çok üstünde seçildi
  (uygulama cihazı açılışta ve jeton yenilenince kaydeder; ek bilgi bir şikayete birkaç kez yazılır). Beta trafiğiyle gözden geçirilmeli.
- **Bilinçli olarak sınırlanmayan:** `POST /complaints/precheck` (yalnızca metin kontrolü, DB/depolama işi yok), kendi tek satırını
  değiştiren uçlar (profil, bildirim ayarı, KVKK onayı), "bir kişi bir kez" kuralı olan uçlar (oy, destek, puan). Fren nedeni listede yazılı.

### K-172 — Yerel doğrulama betiği (`make verify`) ✅
CLAUDE.md §0.1 ("her faz sonunda testler yeşil, uygulama derlenir"), §0.10 (paralel ajanlar). PR açmak ve CI koşturmak her oturumda mümkün
olmadığından, CI'ın API işinin aynısı yerelde tek komutla. Dal `feat/api-faz5-local-verify`. Kod: `scripts/verify.sh`, kökte `Makefile`.
- **`make verify`:** Prisma generate + validate, lint, tip kontrolü, testler (`REQUIRE_DB_TESTS=1`: gerçek PostgreSQL testleri sessizce
  atlanamaz), build, **migration kayması** (yeni, boş bir geçici veritabanına `migrate deploy` + `migrate diff --exit-code`; veritabanı
  sonunda `DROP … WITH (FORCE)` ile silinir, `psql` gerekmez) ve **OpenAPI sözleşmesi güncel mi** (koddan yeniden üretip
  `packages/api-contract/openapi.json` ile karşılaştırır; farklıysa dosyayı güncel hâliyle bırakır ve başarısız olur). Son madde CI'da
  yok; paralel dallarda sözleşmenin koddan geri kalmasını yakalar.
- **`make verify-quick`:** veritabanısız (lint, tip, testler). **`make verify-all`:** + panel (tip, birim testleri, build) + `npm audit
  --omit=dev --audit-level=high` (ağ gerekir). `gitleaks` kuruluysa tam turda çalışma ağacını da tarar.
- **Sır yok:** betik `.env` okumaz; OpenAPI dışa aktarımı uygulamayı ayağa kaldırdığı için gereken `JWT_ACCESS_SECRET` vb. her koşuda
  rastgele, atılabilir değerlerle verilir (veritabanına bağlanılmaz). `TEST_DATABASE_URL` yoksa tam tur açık bir mesajla durur.
- Doğrulandı: tam tur yeşil; bayatlatılmış `openapi.json` ile sözleşme adımı kırmızı; `TEST_DATABASE_URL`siz tam tur mesajla çıkıyor.

### K-173 — Sözleşme testleri: gerçek yanıtlar OpenAPI ile birebir ✅
CLAUDE.md §15 ("tam OpenAPI otomatik üretilecek"), K-103 (panel tiplerini şemadan üretir). Dal `feat/api-faz5-contract-tests`.
- **Ne yapılıyor** (`src/contract.int.spec.ts`): gerçek PostgreSQL üzerinde demo verisi (K-107), gerçek vatandaş oturumu (SMS OTP), gerçek
  panel oturumu (parola + TOTP, `SUPER_ADMIN`) ve API'den oluşturulan randevu + şikayetle, yol parametresi doldurulabilen **her GET ucu**
  çağrılır (en az 60) ve yanıt, o ucun OpenAPI 200 şemasıyla karşılaştırılır: zorunlu alan eksik mi, tür/biçim (uuid, date-time, enum)
  doğru mu, `null` yalnızca `nullable` alanda mı, **şemada olmayan alan** var mı (istemci onu göremez ya da sızıntıdır). Randevu alma ve
  şikayet gönderme yanıtları da aynı şekilde. Doğrulayıcı bağımlılıksız (`src/testing/openapi-validator.ts`; ajv OpenAPI 3.0 `nullable`'ı
  anlamaz) ve kendi birim testleri var.
- **Bulunan ve düzeltilen uyumsuzluklar:** (1) `GET /services/{id}` `unit` bloğunu (ad, adres, telefon, konum) gönderiyordu ama şemada
  yoktu → `PublicServiceDetailDto`. (2) Vatandaş şikayet ayrıntısı (`GET /complaints/{trackingNo}`, ek bilgi/puan/yeniden aç/fotoğraf
  yanıtları) `photos` dizisini gönderiyordu ama şemada yoktu → `ComplaintPhotoDto`. (3) `POST /complaints` ayrıca `photoUploadFailed`
  gönderiyordu → `CreatedComplaintDto`. Alan adları ve değerler değişmedi; yalnızca belge gerçeğe getirildi.
- **Şemasız uçlar:** 29 JSON GET ucunun 200 yanıtı şemasız (kütüphane vatandaş uçları, panel şikayet/içerik/gösterge/rapor uçları).
  Test bunları **yalnızca küçülebilen** bir listede tutar: yeni uç şemasız eklenemez, birine şema yazılınca listeden çıkarılması zorunlu.
  Kütüphane uçlarının belgelenmesi mobil, panel uçlarınınki panel için öncelikli sonraki iş.
- **Kapsam dışı:** kimliği bilinmeyen kayıtların ayrıntı uçları (etkinlik, POI, anket…: demo verisinde kayıt yok) ve 4xx gövdeleri
  (hepsi tek `HttpExceptionFilter`'dan çıkar, `app.e2e.spec.ts` biçimini zaten test ediyor).

### K-180 — Mobil yeni yön: yalnızca kestel.bel.tr'den türetilen uygulama ✅
Kullanıcı kararı (21 Aralık). CLAUDE.md §0.10 ve §19 geçerli; yalnız `apps/mobile` çalışılır, API ve panel işleri durdu.
- **Kapsam:** içerik, menü yapısı, tema, sayfa içerikleri ve istek/öneri sayfası sitedeki gibi; sitenin dışına çıkılmaz. Site dışı bilgi (kendi API'miz dahil) yeni ekran grubunda kullanılmaz.
- **Eski ekranlar silinmez:** Faz 1–4 ekranları yerinde kalır; yeni yön ayrı bir ekran grubu olarak (`feature/web/…`, `ui/webtheme`) eklenir, giriş noktası ayrı bir kök bileşenle seçilir. Karar: hangi kökün varsayılan olacağı yeni grup yeterince olgunlaşınca verilecek (varsayım: yeni grup).
- **Nazik okuma:** saniyede en fazla 1 istek, tanımlayıcı User-Agent, önbellek (sayfa başına en az 15 dk), tek sayfa tekrar çekilmez. Ayrıntı ve bulgular: `docs/KESTEL-WEB-ANALIZ.md`.
- K numaraları bu yön için K-180…K-199.

### K-181 — Site analizi bulguları 🟡
- **Nöbetçi Eczaneler** sitede üçüncü taraf (`eczaneler.gen.tr`) iframe'idir: veri sitenin kendisinde değil. Ayrıştırılmaz; sayfa uygulama içi tarayıcıda açılır. **Nöbetçi Zabıta** sayfası gövdesi görsel/boş: aynı yol.
- **İlk dalga (ayrıştırılan):** haberler, duyurular, müdürlükler, muhtarlıklar, telefon rehberi, SSS, AFAD alanları, ihale kategorileri, imar planları. Kalan sayfalar tarayıcıda.
- **Renk/yazı:** ana renk `#1a3f6a` (`--maincolor`), koyu lacivert `#10304a`, vurgu `#189dc0`, kırmızı düğme `#e41d2d`; web yazı tipleri Lato/PT Sans/Raleway/Gilroy. Mobil sistem fontunu korur (K-025).
- Teyit bekleyen: sitenin otomatik çekilmesi için belediyeden yazılı onay (`TODO(İZİN)`).

### K-182 — İstek ve Öneri: gönderim yapılandırılabilir arayüz arkasında ✅
Sitedeki `/istekveoneri` sayfası, `ulakbel.kestel.bel.tr/WebBasvuru/istekoneri` iframe'idir. Alanlar: Kimlik No, Doğum Tarihi, Ad, Soyad, Cep Telefonu, Email, Başvuru Metni, Kişi Bilgilerimi Gizle, resim doğrulaması.
- **`RequestSubmitter` arayüzü.** (a) **Varsayılan `InAppBrowserSubmitter`:** form uygulama içi tarayıcıda sitenin kendi sayfasında açılır; uygulama hiçbir alanı kendi içinde toplamaz/saklamaz/iletmez (TC kimlik ve doğum tarihi istendiği için KVKK veri minimizasyonu, CLAUDE.md §10.1). (b) `DirectSubmitter`: belediyeden yazılı izin ve resmi uç nokta gelince açılacak, şimdilik **devre dışı** (`TODO(İZİN)`); formun yerel biçimi (alan/doğrulama) yalnız bu arkada kullanılır.
- **Geliştirme ve testlerde canlı siteye hiçbir şey gönderilmez;** testler sahte `RequestSubmitter` kullanır. Resim doğrulaması zaten uygulamadan otomatik gönderimi engeller.
- Ekran: sitedeki başlık ve alan listesi birebir (önizleme), "Formu Kestel Belediyesi sayfasında aç" düğmesi, 112 uyarısı (acil durumlar için değildir).

### K-183 — Marka varlıkları ve telif ✅
- Belediye logosu/kurumsal kimliği için yazılı izin yok (Açık Sorular). Tüm logo/resmî görsel tek `BrandAssets` kaynak paketinde (şimdilik yer tutucu, "K" monogram); izin çıkınca yalnız bu paket değişir.
- Uygulamada "Resmî uygulama değildir / bağımsız hemşehri uygulaması" ibaresi kalır (CLAUDE.md §12). **Mağaza hazırlığı yapılmaz.**
- Site fotoğrafları ve haber metinleri uygulamaya gömülmez; URL'den yüklenir, kaynak (kestel.bel.tr) ve özgün bağlantı gösterilir.

### K-184 — Mobil içerik katmanı: kestel.bel.tr'den okuma ✅
`apps/mobile/.../web/source`. Dal `feat/mobile-web-content`.
- **Ayrıştırıcılar** (`WebParsers`, bağımlılıksız küçük `HtmlScan`): haberler, duyurular + imar planları, müdürlükler + ihale kategorileri, muhtarlıklar, telefon rehberi, SSS, AFAD tablosu. Eksik zorunlu alan = kayıt atlanır; tanınmayan sayfa = boş liste. Telefon/ad yalnız sitedeki haliyle (AFAD koordinatları da sitenin yazdığı gibi, sayıya çevrilmez). Her kayıtta `sourceUrl` + `fetchedAtMs`.
- **Getirici** (`KestelWebFetcher`): yalnız `https://www.kestel.bel.tr`, yalnız GET, uygulama genelinde saniyede en fazla 1 istek (sınır testli), tanımlayıcı User-Agent, kullanıcıya ait hiçbir veri/jeton gitmez (ayrı istemci).
- **Depo** (`KestelWebContent`): 15 dk taze kopya varsa istek yok; ağ hatası ya da **sayfa tanınmazsa** (site değişti) son iyi kopya + hata birlikte döner, boş liste asla yerine geçmez; kopya cihazda (`JsonCache`), çevrimdışı çalışır.
- **Testler:** gerçek sayfalardan kısaltılmış örnek HTML (`WebFixtures`, yalnız test), değişen sayfa, ağ hatası, hız sınırı, izin listesi. Haber/duyuru kopyaları test dışında depoya girmez.
- **Kapsam dışı (K-181):** nöbetçi eczane (üçüncü taraf iframe) ve nöbetçi zabıta (görsel/boş) ayrıştırılmaz; uygulama içi tarayıcıda açılır. Haber/duyuru/ihale **ayrıntı** sayfaları ayrıştırılmaz, tarayıcıda açılır. "Kestel Hakkında" ve KVKK sayfaları standart içerik kutusu kullanmıyor: tarayıcıda açılır.

### K-185 — Mobil web teması ve ekran grubu 🟡
- **Jetonlar** siteden (`KestelWebColors`): `#1a3f6a` ana, `#10304a` lacivert, `#189dc0` vurgu (yalnız süs/simge: beyaz üstünde 3,3:1 olduğundan metin rengi olmaz), `#e41d2d` kırmızı, yüzey `#f5f5f5`, 15 px köşe. Koyu tema aynı tonların okunur karşılığı (sitede koyu tema yok). WCAG AA testi iki temada geçiyor (K-025 yöntemi).
- **Menü:** Ana Sayfa · Haber & Duyuru (sekmeler: haberler, duyurular, ihaleler, imar planları) · Hizmetler · Belediyemiz · İletişim (docs/KESTEL-WEB-ANALIZ.md §7). Sitenin "Hızlı Menü" öğeleri ana sayfada.
- **Eski ekranlar silinmedi:** `KestelimRoot(edition = AppEdition.WEB | LEGACY)`. **Varsayılan WEB.** Eski grup API'ye bağlı olduğundan API dönene kadar kapalı; LEGACY kodu ve testleri yerinde.
- Yeni metinler `web_*` anahtarlarıyla `strings.xml` (TR + EN, tutarlılık testi geçiyor).
- Belediye iletişim bilgileri (telefon, faks, e-posta, adres) sitenin alt bilgisindeki yazıldığı gibi sabit veri (`KestelContact`); kaynak notu ekranda.

### K-186 — Uygulama içi tarayıcı ✅ (köprüler: K-191)
- `InAppBrowser` arayüzü + `ExternalSites` **izin listesi**: yalnız https ve bilinen belediye alan adları (www.kestel.bel.tr, ulakbel, sahiplen, istihdam, kutuphane, keos, kesteledeger.com, eczaneler.gen.tr — yalnız sitenin kendi eczane sayfasının gösterdiği). Başka adres hiçbir yerde açılmaz.
- **Kalan:** şimdilik `LocalUriHandler` ile sistem tarayıcısı; Android Custom Tabs (`androidx.browser`) ve iOS `SFSafariViewController` köprüleri yazılacak (cihazda denenmeli).

### K-187 — Web ekran grubu: site görünümüne yakın arayüz ✅
Dal `feat/mobile-web-polish`. Kullanıcı geri bildirimi: ekranlar sade ve tekdüzeydi.
- Lacivert üst çubuk (solda çekmece menü, ortada marka, sağda arama), hero manzara (çizilmiş tepeler, fotoğraf yok: lisanslı fotoğraf `TODO(VERİ)`), kare "Hızlı Menü" ızgarası, son haber ve duyuru karuselleri, büyük görselli haber kartı (tarih etiketli), duyuruda lacivert kare simgeli kart, alt gezinme, lacivert açılış ekranı, sayfa geçişleri (solma/kayma), yükleme iskeleti.
- Haber görseli URL'den yüklenir; yüklenemezse/çevrimdışıysa çizilmiş yer tutucu (boş kutu yok). Logo/marka kararı değişmedi (K-183).
- Arama yalnızca zaten yüklenmiş haber/duyuru ve menü başlıklarında (ek istek yok). Ana sayfa yalnız haber + duyuru sayfalarını okur; diğer sayfalar açılınca (siteye nazik, K-180).
- Düzen desenleri (kare ızgara, duyuru kartı) PR #77/#78'deki yaklaşımdan esinlenildi, kodları kopyalanmadı; eski ekran grubuna dokunulmadı.
- Koyu tema web grubunda kullanılmıyor (kullanıcı isteği). Erişilebilirlik denetimi (%100/%200 yazı) geçiyor.

### K-188 — Siteye sadakat: menü adı ve sırası alt bilgi menüsünden ✅
Kullanıcı notu: "şaşma" (içerik, menü ve akışlar kestel.bel.tr'den şaşmasın; sitede olmayan özellik/içerik uydurma).
- Menü grupları sitenin alt bilgisiyle aynı ad ve sırada: Belediyemiz, Kestel, Güncel, Planlar-Raporlar, Hizmet Rehberi, İletişim (+ sitenin üst bilgi/ana sayfasında bağlanan diğer siteler). Ayrıntı ayrıştırılmayan sayfalar sitenin kendi sayfasında açılır.
- Uydurma metin kaldırıldı: ana sayfa başlığı artık "Kestel Belediyesi / kestel.bel.tr".
- Bilinçli sapmalar (sitede karşılığı yok, kullanıcı kolaylığı): yerel arama (yalnız yüklü içerikte), çekmece menü, alt gezinmede "Belediye" (yazı tipi büyüyünce "Belediyemiz" kesiliyordu) ve ana sayfa kare menüsünün seçimi (sitenin Hızlı Menü + İstek/Telefon/SSS öğelerinden).

### K-189 — Mobil web arayüzü: sitenin telefon görünümüne göre yeniden tasarım ✅
Dal `feat/mobile-web-pro`. Kullanıcı geri bildirimi: arayüz profesyonel görünmüyordu, site gibi olmalı. Canlı sitenin telefon görünümü 22.12.2026'da ölçüldü.
- **Çerçeve:** her ekranda aynı üst çubuk (menü, ortada marka, arama; renk `#1a3f6a`, önceki `#10304a` yanlıştı) ve alt gezinme. İç sayfalar sitedeki gibi başlar: bant, lacivert başlık, sağda kare geri düğmesi.
- **Bant:** sitedeki kale suru fotoğrafı izinsiz kullanılamaz (K-183); `KestelScene` aynı havayı (tepeler, ağaçlar, sur) kodla çizer. Haber görseli yüklenemezse de bu görünür.
- **Ana sayfa sırası siteyle aynı:** haber kaydırıcısı (kendiliğinden ilerlemez, WCAG 2.2.2), **Hızlı İşlemler** (sitedeki dokuz kutu, aynı ad/sıra/hedef; K-185 ve K-187'deki "Hızlı Menü" adı yanlıştı), haberler, duyurular, etkinlikler, projeler, alt bilgi. Başkan bloğu yok: resmî fotoğraf izni gerekiyor (`TODO(İZİN)`).
- **Yazı tipi:** sitenin kullandığı PT Sans (SIL OFL, `apps/mobile/docs/lisanslar/PT-Sans-OFL.txt`). Web grubu için K-025'teki "sistem yazı tipi" kararının yerine geçer. Ayrılmış ad koşulu nedeniyle dosyalar değiştirilmeden, alt kümeye indirilmeden konur (~900 KB). Simgeler Material Icons (Apache-2.0), yalnız kullanılanlar kod olarak.
- **Kenar boşlukları (hata):** uygulama kenardan kenara çizildiği halde ekranlar sistem çubuklarını hesaba katmıyordu; üst çubuk durum çubuğunun, alt gezinme gezinme çubuğunun altında kalıyordu. Düzeltildi; durum çubuğu simgeleri her zaman açık renk.
- **%200 yazı:** marka ve alt sekme adları sırayla en çok 1,25 ve 1,15 kat büyür (genişlik sabit); aynı sözler başlıkta ve yan menüde tam büyür. Kutular iki sütuna iner.
- Muhtar ve telefon rehberinde süzme alanı; arama Türkçe harf olmadan da bulur ("ihale", "muhtarlik"). AFAD kartında harita düğmesi yalnız koordinat Kestel çevresindeyse çıkar (sitedeki "40.193.357" yazımı 40,193357 okunur).

### K-190 — Ayrıntı sayfaları, sayfalama, ödeme adresi ✅
K-184'teki "ayrıntı sayfaları ayrıştırılmaz" kararını haber, duyuru ve imar planı için değiştirir.
- `WebParsers.article`: başlık, görsel, paragraflar, ara başlıklar, ekli belgeler. Paylaşım düğmeleri ve "Diğer duyurular" alınmaz. Sayfa tanınmazsa tahmin yapılmaz: hata ve "Sitede aç" görünür. Metin siteden okunduğu gibi, kaynak satırıyla gösterilir.
- Son açılan 12 yazı cihazda kalır, çevrimdışı okunur. İhale kategorileri ve müdürlükler hâlâ belediyenin sayfasında açılır.
- Haberlerde "Daha fazla haber": sonraki sayfa yalnız istenince okunur, en çok 16 sayfa.
- E-Belediye / Borç Ödeme adresi bir tanımlayıcı taşıdığından koda yazılmaz; sitenin ana sayfasından okunur, okunamazsa sitenin ana sayfası açılır. Uygulama ödeme bilgisi görmez.

### K-191 — Uygulama içi tarayıcı köprüleri 🟡
- Android: Custom Tabs (`androidx.browser`). iOS: `SFSafariViewController`. Açılamazsa sistem tarayıcısı. İzin listesi (K-186) aynı; eklenenler: `canli.belediye.gov.tr`, `etkinlik` ve `kentrehberi.kestel.bel.tr`, belediyenin dört sosyal medya hesabı (yalnız tam adres).
- **Kalan:** gerçek cihazda denenmedi (derleme ve testler geçiyor).

### K-192 — Site sayfaları uygulama içinde ✅
K-184 ve K-190'daki "ihale kategorileri, müdürlükler ve diğer menü sayfaları belediyenin sayfasında açılır" kararını değiştirir.
- `SitePageParser`, sitenin tekrar eden parçalarını tanır: kişi kartları, yer kartları, bağlantı/belge listeleri, ihale kartları (durumuyla), tablolar, açılır bölümler, metin, görsel. `SitePageScreen` her parçayı her sayfada aynı biçimde çizer. K-190'daki `WebParsers.article` ve haber/duyuru ekranı da bunun içine alındı.
- **Tahmin yok:** hiçbir parça tanınmazsa "Bu sayfa uygulama içinde gösterilemiyor" ve "Belediyenin sayfasında aç" çıkar. Tablo sütun adları yalnız bütün satırlar uyuyorsa yazılır; birleşik hücreli tabloda değerler adsız gösterilir (yanlış ad, yanlış bilgi olur).
- **Belediyenin sayfasında açılmaya devam edenler:** formlar (iletişim, bilgi edinme), nöbetçi eczane (üçüncü taraf çerçeve), nöbetçi zabıta (sayfa içeriği boş), videolar (organizasyon şeması, rezervasyon ve Kamu Spotu K-198 ile uygulamaya alındı), yararlı linklerin alt sayfaları (dış siteler) ve bütün belgeler (PDF, Word). Liste: `Routes.SITE_ONLY`.
- Yalnız `*.kestel.bel.tr` bağlantıları tıklanabilir; sayfadaki dış adresler metin olarak kalır.
- Sayfalı listelerde "Sonraki sayfa" yalnız istenince okunur. Son açılan 24 sayfa cihazda kalır.
- Kişi adları ve fotoğraflar açılışta siteden okunur; depoda yoktur. Test örnekleri uydurmadır.
- **Kalan:** gerçek cihazda denenmedi.

### K-193 — Siteye sadakat: arama, İletişim grubu, kaynak satırı ✅
Kullanıcı isteği (22.12.2026): "web sitesinin aynısı olsun", "sapmaları da sitedeki haline çek". `feat/mobile-web-site-fidelity` dalındaki değişiklikler yeni tasarıma (K-189) taşındı; dal birleştirildi, orada geliştirme bitti.
- **Arama sitenin kendi araması:** `GET /arama?keyword=`. K-188'deki yerel arama ve "Hizmetler ve Sayfalar" sonuçları kalktı. Site her tuşta sorar; uygulama yazma 600 ms durunca bir kez sorar, 2 harften kısa sözü göndermez. Aranan söz ve sonuçlar cihazda saklanmaz. Sonuçlar uygulama içinde açılır (K-192).
- **"Hızlı Menü" ile "Hızlı İşlemler" ayrı şeylerdir:** canlı sitede ana sayfada dokuz kutuluk "Hızlı İşlemler", arama panelinde dört öğelik "Hızlı Menü" (Haberler, Duyurular, Organizasyon Şeması, Nöbetçi Eczaneler) var. Uygulamada da böyle. Diğer daldaki 11 öğelik ana sayfa listesi bu yüzden alınmadı.
- **"Kaynak / Sitede aç" satırı kalktı** (site göstermiyor). Kaynak, "Resmî uygulama değildir" notunda yazar; okunamayan sayfada "Belediyenin sayfasında aç" düğmesi kalır.
- İletişim sekmesinde sitenin İletişim grubu var. Alt gezinmede sitenin adı "Belediyemiz"; dar ekranda sığmazsa harf kesilmez, yazı biraz küçülür.
- Kalan bilinçli sapmalar: alt gezinme çubuğu ve çizilmiş kale bandı (fotoğraf izni yok).

### K-194 — Görsel büyütme ve haber galerisi ✅
Kullanıcı isteği (22.12.2026): "Görsel büyütmeyi ekle". Sitede de görsele dokununca tam ekran açılır, galeride sağa sola geçilir; duyuruların çoğu ancak büyütünce okunan taranmış belgedir.
- `ImageViewer`: iki parmakla ya da çift dokunuşla yakınlaştırma (en çok 5 kat), sürükleme, sayfa sayfa geçiş. Her hareketin düğmesi de var (yakınlaştır, önceki, sonraki, kapat; WCAG 2.5.1). Görsel dosyanın kendi çözünürlüğünde açılır (`RemoteImage(fullSize)`), yoksa büyütünce bulanıklaşır.
- Haberin öteki fotoğrafları sitedeki gibi küçük kareler halinde; dokununca kendi sırasında açılır.
- Paralel oturumun `feat/mobile-web-details` dalı birleştirilmedi: haber/duyuru ayrıntısı K-190/K-192 ile zaten var. O daldaki görsel büyütme fikri buraya alındı (orada tarayıcıda açılıyordu).
- **Kalan:** parmak hareketleri gerçek cihazda denenmedi.

### K-195 — Gerçek cihaz denemesi ve platform temizliği 🟡
- `ci.yml` ve `ios.yml` elle çalıştırılınca ("Run workflow") uygulama açılır, sekmeler, haber, görsel büyütme ve ekran döndürme denenir; ekran görüntüleri `android-smoke` / `ios-smoke` çıktısındadır. Betikler: `apps/mobile/scripts/emulator-smoke.py` (adb), `iosApp/iosAppUITests/SmokeTest.swift` (XCUITest).
- **Bulunan hata:** küçültülmüş (R8) yayın sürümü açılışta çöküyordu; Room, WorkManager veritabanını yansımayla kurar ve kurucusu silinmişti. `proguard-rules.pro` kuralı eklendi. Debug derlemesinde görünmez.
- `-Pkestelim.debugSignedRelease`: yayın derlemesini yerel debug anahtarıyla imzalar (yalnızca telefonda denemek için; mağaza için değil).
- Site sürümü konum kullanmadığı için o izin istenmez (bildirim izni K-203 ile, yalnız kullanıcı açınca); kendi API'mizi okuyan ana ekran widget'ı kapalı (`LEGACY` için kod duruyor).
- Bağlantı hatasından sonra ekrana ya da uygulamaya dönünce kendiliğinden yeniden denenir.
- iOS: uygulama simgesi, açılış ekranı, imzasız cihaz IPA'sı (elle çalıştırmada).
- iOS simülatöründe gezinti ilk kez baştan sona geçti (22.12.2026, çalışma 51188325126). Gerçek iPhone denemesi bekliyor.

### K-196 — Belediye amblemi (deneme sürümü) 🟡
Kullanıcı kararı (22.12.2026): "logo olarak K harfi değil de Kestel Belediyesi'nin logosunu kullan". K-183'ün yer tutucu "K" işaretinin yerini alır; kaynak, kullanıcının PR #76'da verdiği amblem görselidir.
- **Yayın kapısı:** belediyeden yazılı izin yok (`BrandAssets.OFFICIAL_LOGO_ALLOWED = false`). İzin gelmeden Play Store / App Store'a **gönderilmez**.
- "Resmî uygulama değildir" yazısı ilk açılış tanıtımında, ana sayfanın altında ve menü sayfalarında amblemle birlikte görünür.
- **Kaldırmak için:** `BrandAssets.SHOW_EMBLEM = false`; ayrıca `composeResources/drawable/kestel_logo.png`, Android `drawable-nodpi/ic_launcher_foreground.png`, iOS `AppIcon.appiconset` ve `LaunchLogo.imageset` değiştirilir.
- `TODO(VERİ)`: kaynak ~240 px, kenarlar yumuşak; belediyeden vektör dosya istenmeli.

### K-197 — Siteye daha yakın, daha gelişmiş arayüz ✅
Kullanıcı isteği (22.12.2026): "web sitesi gibi olsun ve gelişmiş uygulama olsun, Konak Belediyesi'nin uygulaması gibi". İçerik ve adlar yalnızca siteden; örnek uygulamadan yalnızca düzen alındı.
- İç sayfaların üstünde sitenin kendi banner fotoğrafı ve turkuaz-mavi geçişi. Fotoğraf çalışırken siteden yüklenir, uygulamaya gömülmez; internet yoksa çizim görünür.
- Hizmetler ve Belediyemiz iki sütun kutu (ad solda altta, simge sağ üstte dairede); her grubun rengi ayrı. Büyük yazıda tek sütun.
- Ana sayfada fotoğrafın üstüne oturan arama kutusu; "Hızlı İşlemler" renkli simgelerle.
- İlk açılışta üç sayfalık tanıtım (bir kez, her an "Atla").
- Haber, duyuru, ihale ve imar planında "Paylaş": başlık ve sitedeki adres, telefonun kendi paylaşma ekranıyla.

### K-198 — Betikle çizilen sayfalar uygulama içinde: Başkan, salon takvimi, organizasyon şeması, videolar ✅
Kullanıcı isteği (22.12.2026): "daha da geliştir". Bu sayfalar sitede tarayıcı betiğiyle çizilir; veri sayfa kaynağında durur ve oradan okunur (`SpecialPages`). Ek istek ya da dış servis yok.
- **Başkan:** sitenin menüsündeki ilk grup uygulamada yoktu. Özgeçmiş, fotoğraflar (küçük hâlleriyle, dokununca büyür) ve "Başkan'a Mesaj" (belediyenin kendi formu, tarayıcıda). Sitedeki "Başkan'ın Videoları" boş olduğu için menüde yok; site eklerse Başkan sayfasında görünür.
- **Salon Rezervasyon:** iki salonun takvimi ay görünümünde; dolu güne dokununca o günün kayıtları. Kaydı olmayan gün için **"boş" denmez**, "Takvimde kayıt yok" yazar ve görevliye sorulması istenir. Sitenin kaynağında yorum satırı olarak kalmış eski salonlar okunmaz; verisi okunamayan salon hiç gösterilmez (her günü boş sanılmasın).
- **Organizasyon Şeması:** Başkan'a bağlı müdürlükler, sonra her başkan yardımcısı açılır kartta.
- **Kamu Spotu:** video adları; dokununca YouTube açılır. Ön izleme resmi yok: kullanıcı seçmeden YouTube'a istek gitmesin. İzinli adreslere yalnız `youtube.com/watch?v=<kimlik>` biçimi eklendi.
- Android tek renkli simgede "K" yerine kale silueti.
- Kişi adları ve fotoğraflar çalışırken siteden okunur; test örnekleri uydurmadır.

### K-199 — Kaydettiklerim, geniş ekran, yenileme ✅
Kullanıcı isteği (22.12.2026): "uygulama çok iyi olana kadar sürekli devam et".
- **Kaydettiklerim:** haber, duyuru, ihale ve imar planında "Kaydet". Metniyle birlikte yalnız cihazda saklanır (en çok 100), internet yokken de açılır; sayfa yeniden okununca saklanan metin de yenilenir. Yan menünün en üstünde. Hesap ve sunucu yok.
- **Yatay telefon ve tablet:** içerik en çok 720 dp genişlikte ortalanır, şerit ve sekmeler kenardan kenara uzanır (kamera çentiğinin yanındaki açık renkli boşluk kalktı). Haber kartında fotoğraf solda. Alçak ekranda banner kısalır.
- Ana sayfa da aşağı çekilince yenilenir; internet yokken gösterilen kopyanın tarihi yazar.
- İletişim'de adres, telefonun harita uygulamasında aranır. Site koordinat yayımlamadığı için nokta tahmin edilmez.
- Görselde çift dokunuş JVM testinde çalışıyor; iOS simülatör testinde XCTest'in çift dokunuşu Compose'a ulaşmadı, gerçek iPhone'da denenmeli.
- Sayfa metinlerindeki telefon numaraları arar, e-posta adresleri posta uygulamasını açar (`ContactLinks`); web adresleri K-192'deki gibi metin kalır.
- Bağlantı yokken açık duran ekran 5, 15 ve 45 saniye sonra kendiliğinden yeniden dener (emülatörde ilk istek düşünce ana sayfa hata kartında kalıyordu).

### K-200 — Yeni işareti, menüde arama, diğer haberler, kısayollar, iPad ✅
Kullanıcı isteği (23.12.2026): "sabaha kadar uygulamayı geliştir, yeni şeyler ekleyebilirsin". Numara aralığı K-200…K-219 olarak uzatıldı.
- **"Yeni" işareti:** son ziyaretten sonra listenin başına eklenen haber ve duyurular; açılınca ya da 3 gün sonra kalkar. İlk okumada hiçbir şey yeni sayılmaz. Haberler sekmesinde kırmızı nokta. Yalnız cihazda tutulur. Bildirim değildir: uygulama kapalıyken site okunmaz.
- **Arama:** yazılan sözcüğe uyan menü başlıkları, sitenin sonuçlarının üstünde hemen ve internetsiz çıkar (Türkçe harf farkı aranmaz).
- Haberin altında "Diğer Haberler" (ana sayfa için zaten okunmuş liste; siteye ek istek yok).
- Bulunulan sekmeye yeniden dokununca sayfa başa döner.
- **Simgeye uzun basınca:** Duyurular, İstek ve Öneri, Telefon Rehberi. `kestelim://` adresleri web sürümünde de çalışır; yalnız ekran açar.
- iOS hedefi iPad'i de kapsar (`TARGETED_DEVICE_FAMILY 1,2`); düzen K-199'daki geniş ekran düzenidir. Gerçek iPad'de denenmedi.

### K-201 — Uygulama Hakkında ✅
Yan menünün sonunda: sürüm, "resmî uygulama değildir" notu, bilgilerin kaynağı, gizlilik, lisanslar. "Bu telefondaki verileri sil" kaydedilenleri, internetsiz kopyaları ve "Yeni" işaretlerini siler (`KestelWebContent.forget`); yeni bir saklama anahtarı listeye eklenmezse test düşer. Görsel önbelleğini işletim sistemi yönetir, düğme onu silmez.

### K-202 — Sesli dinleme, toplanma alanında arama ✅
- Haber, duyuru, ihale ve imar planı sayfasında **"Sesli dinle"**: telefonun kendi Türkçe sesi okur (Android TextToSpeech, iOS AVSpeechSynthesizer), sayfadan çıkınca durur. Türkçe ses yoksa bunu söyler. Uygulama metni hiçbir yere göndermez; Android'de sesi üreten hizmet kullanıcının telefonunda seçili olandır.
- AFAD toplanma alanları park ve mahalle adına göre süzülür.
- iPhone deneme dosyası Release derlemesidir (Debug'da kaydırma yavaştı).
- Sitenin yalnız dosya adıyla yayımladığı belgeler sözcük olarak görünür ("2025-2029 stratejik plani"); sitenin yazdığı başlıklara dokunulmaz.

### K-203 — Yeni haber ve duyuru bildirimi, sunucusuz ✅ (iOS'ta gerçek telefonda denenmedi)
- Yan menüde **"Bildirimler"** anahtarı. Kapalı gelir; telefonun izni yalnız kullanıcı açınca istenir, izin yoksa "Ayarları aç" gösterilir.
- Telefon günde birkaç kez (en sık 6 saatte bir, 08.00–21.00) sitenin haber ve duyuru sayfasını okur, yeni olanı yerel bildirimle söyler. Sunucu, hesap, jeton yok. Android WorkManager, iOS BGAppRefreshTask; **iOS zamanı kendi seçer**, bildirim geç gelebilir.
- Uygulamada zaten görülen haber bir daha bildirilmez; internet yoksa sonraki turda söylenir.
- Dokununca haber uygulamada açılır: `kestelim://page/haberler/<ad>`. Bu adres yalnız haber ve duyuru sayfalarını kabul eder.
- Bildirim başlığı "Yeni haber" / "Yeni duyuru"; belediye adına gönderilmiş gibi yazılmaz.

### K-204 — Soldan kaydırınca geri ✅
- İç sayfalarda ekranın sol kenarından kaydırmak bir önceki sayfaya döner; yan menüyü kaydırarak açmak yalnız beş ana sekmede çalışır. Menü düğmesi her sayfada durur.

### K-205 — Haberde yazı boyutu düğmesi ✅
- "Sesli dinle"nin yanındaki düğme haber metnini iki adımda büyütür, üçüncü dokunuşta normale döner. Telefonun kendi yazı boyutunun üstüne eklenir (toplam en çok 2,2 kat) ve telefonda hatırlanır.

### K-206 — Duyurularda görsel ✅
Kullanıcı isteği (23.12.2026): "Duyurular kısmında duyuruyla alakalı görsel olabilir". Sitenin duyuru listesinde yalnız megafon simgesi vardır; görsel duyurunun kendi sayfasındadır.
- Duyurular listesinde duyurunun görseli haber kartı gibi büyük, ana sayfada satırın başında küçük görünür. Görseli olmayan duyuruda megafon kalır.
- Her duyurunun sayfası bunun için bir kez okunur, görselin adresi telefonda hatırlanır; görsel uygulamaya gömülmez.

### K-207 — Kütüphane, etkinlikler ve sahiplendirme uygulamanın içinde ✅
Kullanıcı isteği (23.12.2026): kütüphane randevusu ve belediyenin diğer hizmetleri uygulamadan ulaşılabilsin.
- Okunan siteler belediyenin kendi adresleriyle sınırlıdır: `kutuphane.kestel.bel.tr` (kitap kataloğu), `kesteledeger.com` (kültür-sanat etkinlikleri), `sahiplen.kestel.bel.tr`. Hepsi yalnız okunur, saniyede en çok bir istek kuralı ortaktır.
- **Kütüphane:** kitap uygulamada aranır; rafı ve o an alınıp alınamayacağı kitap açılınca sorulur. Arama sözleri telefonda saklanmaz.
- **Masa ayırtma** belediyenin sayfasında açılır: üyelik T.C. kimlik no, şifre ve güvenlik kodu ister; uygulama bunları toplamaz ve göndermez. Uygulama içinden randevu, belediyenin vereceği bir arayüz (API) ve izinle olur. `TODO(İZİN)`
- **Etkinlikler:** site yıl yazmaz; uygulama da yalnız gün ve ayı gösterir. `etkinlik.kestel.bel.tr` 23.12.2026'da sunucu hatası verdiği için o düğme de bu listeyi açar.
- **Projeler:** `kesteledeger.com/tr/projelerimiz` listesi görselleriyle uygulamada açılır, adıyla süzülür.
- **Sahiplen:** yalnız yuva bekleyen kedi ve köpekler; başvuru belediyenin iletişim sayfasındadır. Üçüncü sekmede aynı sitenin hayvan bakım yazıları okunur.

### K-208 — Uygulamanın tarayıcı sürümü (önizleme) ✅
Kullanıcı isteği (23.12.2026): uygulama bir web sitesiyle de açılabilsin.
- Aynı ekranlar Kotlin/Wasm ile tarayıcıda çalışır; ayrı bir arayüz yazılmaz. Yalnız istenince derlenir: `./gradlew :composeApp:wasmJsBrowserDistribution -Pkestelim.web=true` (Android ve iOS derlemesi etkilenmez). iPhone'da iOS 18.2 ve üstü gerekir.
- Belediyenin siteleri başka bir sitenin kendilerini tarayıcıdan okumasına izin vermez (CORS). Önizleme, sayfanın yanındaki `site/` klasöründeki kopyayı okur; bu kopya depoya konmaz.
- Herkese açık yayın için gerekenler: bir sunucu, siteyi okuyup aktaran küçük bir ara servis ve amblem için belediyenin yazılı izni. Bunlar olmadan herkese açık adrese konmaz. `TODO(İZİN)`

### K-209 — Takılmadan ve kapanmadan çalışma ✅
Kullanıcı isteği (23.12.2026): "uygulama kullanırken kasmasın, aksamasın, uygulamadan atmasın".
- Sayfaların okunması ve telefondaki kopyaların açılması ekranı çizen iş parçacığının dışında yapılır.
- Telefonda kopyası olan sayfa hemen gösterilir, yenisi arkadan gelir; internet yoksa kopyanın tarihi yazılır.
- Sitede iki kez geçen bir satır uygulamayı kapatamaz; her satırın anahtarı ayrıdır.
- Duyuru görselleri sıraya tek tek girer; kullanıcının açtığı sayfa onların arkasında beklemez.
- CI'daki emülatör denemesi, internet kapalıyken 6.000 rastgele dokunuş yapar; uygulama kapanır ya da donarsa deneme başarısız olur.

### K-210 — Nöbetçi eczane uygulamanın içinde ✅
Kullanıcı isteği (23.12.2026): "nöbetçi eczane için web siteye yönlendirmesin, direkt uygulama içerisinde göstersin".
- Belediyenin sayfası başka bir siteyi (eczaneler.gen.tr) gömer; o site otomatik okumayı kapatmıştır, zorlanmaz. Bursa Eczacı Odası da öyledir.
- Kaynak: Eczane Adresi'nin açık servisi (`eczaneadresi.com/api/public/v1`). Verisi e-Devlet / TİTCK listesidir, uygulamalarda kullanımına CC BY 4.0 ile izin verir. Ekranda "Veri: Eczane Adresi" bağlantısı bu yüzden zorunludur.
- Kullanıcıya ait hiçbir şey, konum da, gönderilmez; yalnız "Bursa / Kestel" sorulur.
- Biten nöbet, eski kopyadan bile gösterilmez. Gece yarısından sonra liste ertesi güne geçse de nöbeti süren eczane kalır. "Liste henüz yayımlanmadı" ile "nöbetçi yok" ayrı yazılır. e-Devlet listesine düğme vardır.

### K-211 — Randevu ve Rezervasyon, spor tesisleri ✅
Kullanıcı isteği (23.12.2026): tenis sahası randevusu ve kütüphane rezervasyonu.
- Belediyenin aldığı bütün randevu ve başvurular tek ekrandadır. Hepsi belediyenin kendi sayfasında yapılır: üyelik ve kimlik bilgisi isterler, uygulama bunları istemez. Uygulama içinden göndermek için belediyenin izni ve bir servisi gerekir. `TODO(İZİN)`
- Tenis: belediyenin sitelerinde kort ya da çevrim içi kort randevusu bulunmadı. Ekran bunu açıkça yazar ve çağrı merkezini aratır.
- Spor tesisleri, belediye haberlerinin bağlantı verdiği Kestel Belediyespor sitesinden okunur.
- Kütüphane sayfasındaki doluluk yüzdesi farklı okumalarda hiç değişmediği için gösterilmez.

### K-212 — Tarih ve Turizm Haritası yeniden çizildi ✅
Kullanıcı isteği (23.12.2026): harita daha net olsun, aynı biçimde geliştirilsin.
- Sitedeki görsel 1772×1266 noktadır, daha büyüğü yoktur; yakınlaşınca yazılar okunmaz. İlçe haritası uygulamada çizgi olarak yeniden çizildi: her büyüklükte nettir ve internetsiz açılır.
- Köyler, yollar, göller ve gezilecek yerler belediyenin 2012 haritasındakilerdir. Bir yere dokununca oradakiler, belediyenin tanıtım sayfası ve yol tarifi çıkar. Harita ölçekli değildir; yol tarifi telefonun haritasında yer adıyla aranır.
- Eklenen yerler belediyenin kendi sitelerinde sayfası olanlardır; haritadaki konumları yayımlanmadığı için ayrı listelenir.
- Belediyenin özgün haritası ekranın altında durur ve büyütülebilir.

### K-213 — "İnternet yok" yalnız internet yokken yazılır ✅
- Sunucu hata yanıtı verdiğinde (404 gibi) ekran "İnternet bağlantısı kurulamadı" diyordu. Artık sayfanın açılamadığını yazar; bulunamayan sayfa arka arkaya yeniden istenmez.

### K-214 — Menüler ihtiyaca göre sıralandı ✅
Kullanıcı isteği (23.12.2026): çok kullanılanlar üstte olsun, Hizmetler'de haber ve duyuru tekrar etmesin, kütüphane işlemleri eklensin, Belediyemiz de toplu olsun.
- Ping bir sitenin kullanımını ölçmez; hizmet başına kullanım sayısı yayımlanmıyor. Dayanaklar: belediyenin 2025 Faaliyet Raporu (kütüphaneden ayda ortalama 4.504 kişi yararlanıyor, çevrim içi tahsilat %72,81 artmış, borç ödeme ile şikâyet ve öneri başta sayılıyor) ve diğer belediye uygulamalarında ortak olanlar (nöbetçi eczane, borç, talep). Aralarındaki sıra bizim değerlendirmemizdir.
- Ana sayfadaki dokuz kutu artık bu sırayı izler. Sitedeki "Hızlı İşlemler" sırasından bilerek ayrılır; E-Belediye ile Borç Ödeme aynı sayfayı açtığı için tek kutudur.
- Hizmetler ve Belediyemiz: üstte altı kutu, altında konu başlıklarıyla satırlar. Yan menü sitenin menüsünü olduğu gibi korur.

### K-215 — Şehitlerimiz ve Galeri ekranları, gerçek fotoğraflı kutular ✅
Kullanıcı isteği (23.12.2026).
- "En Çok Gerekenler" başlığı iki menüden de kalktı; Yaşam ve Etkinlik, Kütüphane İşlemleri'nin üstünde. Nöbetçi eczane simgesi çerçeveli "E".
- Kütüphane ve Başkan'ın Özgeçmişi kutularında fotoğraf var. Fotoğraflar belediyenin sitelerinden açılışta okunur, uygulamaya gömülmez; okunamazsa simge görünür.
- Şehitlerimiz: Türk bayrağı ölçüleriyle çizilmiş ay yıldız ve "Vatan size minnettardır". Site yalnız yılı bildiğinde 1 Ocak yazdığı için o kayıtlarda yalnız yıl gösterilir.
- Galeri: belediyenin Kestel albümü tam boy, altında belediyenin YouTube kanalından elle seçilmiş dokuz video. K-198'deki "video resmi gösterilmez" kararı değişti: resim YouTube'un çerezsiz resim sunucusundan gelir, video YouTube'da oynar.
- Site, müdürlüklerin kendi telefon ve e-postasını yayımlamıyor. Müdürün altında bu açıkça yazılır ve İletişim Merkezi ile belediyenin e-postası sunulur; site bilgi eklerse adın altında kendiliğinden çıkar.
- Sitenin küçük kesitleri (370×200) yerine asıl fotoğraflar okunur.

### K-216 — Ana sayfada "bugün", hava durumu, acil hatlar, fotoğraflı başlıklar ✅
Kullanıcı isteği (23.12.2026): diğer belediye uygulamalarını inceleyip arayüzü geliştir; Belediyemiz ve Hizmetler kendi fotoğrafıyla açılsın.
- Ana sayfada aramanın altında hava, o an nöbetçi eczane ve yedi gün içindeki ilk etkinlik durur. Okunamayan bölüm boş gösterilmez, hiç gösterilmez.
- Hava durumu MET Norway'in açık servisindendir (CC BY 4.0, ekranda adı yazar). Yalnız Kestel'in sabit noktası sorulur; bir saatten sık okunmaz. Eskimiş kopya "şu an" diye gösterilmez.
- Etkinlik listesi yıl yazmaz; yıl, listenin yeniden eskiye sırasından bulunur. Yaklaşan etkinlikler üstte, geçmiştekiler altta.
- Acil ve Arıza Hatları internetsiz de çalışır. BUSKİ ve UEDAŞ'ın kesinti listeleri okunmaz (siteleri geliştirme ortamından açılmadı), yalnız bağlantı verilir.
- Sayfa başlığı artık fotoğrafın üstünde, geri düğmesi solda: aynı başlık yaklaşık 60 dp daha az yer kaplar.
- Belediyenin sitelerinde belediye binasının dış fotoğrafı bulunamadı. Belediyemiz'de "Meydan Kestel", Hizmetler'de belediyenin araç filosu fotoğrafı kullanılır; ikisi de belediyenin sitelerinden açılışta okunur.
- Saniyede bir istek sınırı artık site başınadır; böylece yavaş bir site ötekileri bekletmez. 20 dakikadan uzun arka planda kalan uygulama öne gelince sayfasını yeniler.

### K-217 — Namaz vakitleri, son depremler, kişisel Hızlı İşlemler ✅
- Namaz vakitleri hesaplanmaz; Diyanet'in Kestel sayfasındaki tablodan okunur (15 günde bir, sonrası internetsiz çalışır). Tablo tanınmazsa vakit gösterilmez.
- Depremler AFAD'ın listesinden: Kestel'in 200 km çevresi, son 7 gün. Ana sayfada yalnız son 24 saatte 4 ve üzeri olan görünür. Ekranda "erken uyarı değildir" yazar.
- İki servise de yalnız Kestel'in sabit yeri sorulur. AFAD ve Diyanet'in uygulamalar için yazılı bir kullanım koşulu bulunamadı; mağaza yayınından önce sorulmalı (`TODO(İZİN)`).
- Ana sayfadaki kutular kullanıcının seçimidir (3–9 kutu, yalnız telefonda durur, "Uygulama verilerini sil" ile gider).

### K-218 — Uygulamanın kendi renkli simgeleri ve başkan kartı ✅
Kullanıcı isteği (23.12.2026): simgeler özgün olsun, başkanın düğmesinde fotoğrafı bulunsun.
- Menü, kutu ve satırlardaki hazır tek renk simgelerin yerini `Art.kt` içindeki renkli çizimler aldı: tek palet, 48x48, tamamı bu uygulama için çizildi. Geri, arama ve sekme gibi küçük denetimlerde sade simge kalır.
- Belediyemiz'in başında başkanın fotoğrafı, adı, özgeçmişi ve mesaj düğmesi olan kart durur. Fotoğraf sitelerinden açılışta okunur; okunamazsa çizim görünür.

### K-219 — Net haber fotoğrafı, ana sayfada etkinlikler, kütüphanenin dış görünüşü ✅
Kullanıcı isteği (23.12.2026).
- Site listeleri fotoğrafların 370x200 kopyasını verir. Ana sayfa slaytı ve haber kartları artık asıl fotoğrafı okur, okunamazsa küçük kopyaya döner. Slaytta fotoğraf kendi oranında durur, yazı altındadır.
- Etkinlikler ana sayfada Hızlı İşlemler'in hemen altında, Haberler'de ikinci sekmededir. Etkinlikler kutusu en yakın etkinliğin görselini gösterir. Yaklaşan yoksa son etkinlikler görünür.
- Kütüphane kutusundaki görsel K-220 ile değişti.
- Etkinlikler sayfasının ve sekmesinin başında genel bir etkinlik fotoğrafı (Kestel korosu), Namaz Vakitleri'nde Vani Mehmet Efendi Camisi ve altta Kestel'in üç camisinin fotoğrafı durur; hepsi belediyenin sayfalarından adresle okunur.
- Eczane fotoğrafı veren, kullanılabilir bir kaynak yok: nöbetçi eczanenin kartında tabelasında kendi adı yazan bir vitrin çizimi vardır.
- Belediyemiz'de başkanın altındaki sıra: Başkan Yardımcıları, Müdürlükler, Muhtarlıklar, Meclis Üyeleri.
- Nöbetçi eczane ekranından e-Devlet düğmesi, liste saati ve veri kaynağı satırı kalktı. e-Devlet düğmesi yalnız gösterilecek eczane yoksa çıkar; kaynağın adı (CC BY 4.0) Uygulama Hakkında sayfasındadır.

### K-220 — Millet Kütüphanesi'nin kendi fotoğrafları ve anlık doluluk ✅
Kullanıcı gösterdi (23.12.2026): kütüphanenin rezervasyon sayfasında (`kutuphane.kestel.bel.tr/rezervasyon/`) binanın kendi fotoğrafları var.
- Ana sayfa kutusunda fotoğraf yoktur, kütüphane simgesi vardır (kullanıcı isteği, 23.12.2026). Kütüphane sayfasının başında dış cephe, sayfada beş fotoğraf durur. Hepsi adresle okunur, depoya konmaz.
- Aynı sayfadaki anlık doluluk oranı Kütüphane ekranında görünür. Saklanmaz; okunamazsa satır çıkmaz. Masa ayırma belediyenin sayfasında kalır.

### K-221 — Haritada her köyün tanıtımı, görülecek yerleri ve yolu ✅
Kullanıcı isteği (23.12.2026): haritada dokunulan yerin tarihi ve doğal güzellikleri, bilgisi ve yol tarifi altta açılsın.
- 30 yerin hepsinde kısa tanıtım, eski ad ve "Nasıl gidilir?" yazısı vardır. Görülecek yere dokununca bilgisi ve kendi yol tarifi açılır. Metinler `MapGuide.kt` içindedir ve internetsiz okunur.
- Metinler kendi cümlelerimizle derlendi. Kaynaklar: belediyenin Gezilecek Yerler ve proje sayfaları ile 2025-2029 Stratejik Planı, Kestel Kaymakamlığı tarih sayfası, Büyükşehir'in rota sayfası, Kestel Yöre gazetesinin "Köylerimiz" yazıları, Kestel Online, Doksanüç Muhacirleri Derneği, Bursada Bugün, Bursa Hakimiyet, KÜRE Ansiklopedi, Dergi Bursa, Vikipedi (Barakfakih).
- Rivayetler rivayet diye yazılır. Kaynakların çeliştiği tarihler (ör. Dimboz 1302/1303/1306, Aksu çeşmesi) kesin verilmez. Bilgisi bulunmayan yerde yalnız haritada işaretli olduğu söylenir.
- Koordinat tahmin edilmez; yol tarifi, telefonun haritasında yer adıyla açılır. Yönler belediyenin çizimindeki yollara dayanır. `TODO(VERİ)`: belediyeden doğrulanmış koordinatlar ve metin onayı.
- 2012 haritasındaki "Nüşhetiye", belediyenin muhtarlık listesindeki yazımla "Nüzhetiye" oldu.

### K-222 — Ana sayfada "Kestel'i Keşfet", aramada köyler ✅
- Ana sayfanın altında belediyenin fotoğraflarıyla altı gezilecek yer gösterilir; dokununca o köyün sayfası açılır (K-223). Eski harita kutusunun yerini aldı.
- Uygulama araması köyleri, eski adlarını (ör. "Dimboz") ve bilgisi olan görülecek yerleri de bulur.

### K-223 — Her köyün ve mahallenin sekmeli sayfası, sayfaların üstünde kendi fotoğrafı ✅
- 30 köy/yer ile ilçe merkezinin 5 mahallesi ve Serme için ayrı sayfa: Tanıtım, Gezi, Ulaşım, Muhtarlık. Muhtar bilgisi belediyenin sayfasından canlı okunur, uygulamaya gömülmez.
- Belediyenin sayfaları ve haberler açılınca üst şeritte kale değil, o sayfanın kendi fotoğrafı durur (ikincisi varsa ikincisi; ilki hemen altta bütün hâliyle görünür).
- Listelerdeki dağ simgesi yerine yerin fotoğrafı var. Fotoğraflar kestel.bel.tr, kesteledeger.com ve rota.bursa.com.tr'den çalışırken yüklenir. Proje çizimleri (Seymen TOKİ, Kazancı Mesire) ve yapay görüntüler kullanılmadı.
- Doğrulanabilir fotoğrafı bulunmayan 17 köy ile 3 mahallede yerin haritadaki konumu çizilir; başka yerin fotoğrafı konmaz.
- Mahalle bilgileri: belediye haberleri, kestelyore.com, kestelonline.com, tr.wikipedia (Serme). Yeni Mahalle için bilgi bulunamadı; kısa bırakıldı.

### K-224 — Etkinlikler kutusunda düz simge ✅
- Kutudaki son etkinliğin afişi kaldırıldı; yerine sahne ve yıldız simgesi geldi. Hızlı işlem kutularının hiçbiri artık fotoğraf taşımaz.

### K-225 — Yana kayan sıralar sayfanın hizasında, kütüphanede fotoğraf sırası yok ✅
- "Kestel'i Keşfet" kartları kaymak yerine ızgarada durur: telefonda iki, geniş ekranda üç sütun; hepsi bir bakışta görünür.
- Haber, etkinlik, cami ve saatlik hava sıraları geniş ekranda sayfa sütununun dışına taşmaz.
- Kütüphane sayfasındaki küçük fotoğraflar kaldırıldı; üstteki geniş fotoğraf kaldı.

### K-226 — Ana sayfada "Mahallem"; kale çizimi kaldırıldı ✅
- Kullanıcı mahallesini ya da köyünü listeden kendisi seçer; seçim yalnızca telefonda saklanır, konum okunmaz. Ana sayfada mahallenin kartı, belediyenin son duyurularından başlığında o mahalle geçenler (en çok iki) ile durur.
- Fotoğraf yüklenirken görünen çizimde artık kale yok; yalnız dağ ve ağaçlar. İletişim ve Hava Durumu sayfalarının üstünde kendi fotoğrafları var.
- Web önizlemesi, tarayıcının önbelleğe izin vermediği yerlerde (gizli sekme gibi) açılış ekranında takılmaz.

### K-227 — Kale her sayfanın üstünde değil; arama yazmaya hazır açılır ✅
- Kendi fotoğrafı olmayan sayfaların üstünde artık kale yok: hizmet sayfalarında belediyenin araçları, belediye sayfalarında Kestel meydanı, galeride şelale.
- Arama açılınca kutu yazmaya hazırdır; bir sonuca götüren son beş arama yalnız telefonda saklanır, "Temizle" ile silinir.
- Fotoğraflı haberde önce başlık, sonra fotoğraf gelir. Müdürlükler öbür listeler gibi tek kartta durur.
- "Verileri sil" mahalle seçimini ve son aramaları da siler.

### K-228 — Köy sayfalarında yalnız doğa ve tarih; harita küçük resimleri yok ✅
- Kullanıcı isteği: belediye çalışmaları (doğal gaz, gölet ve bina inşaatı, voleybol sahası, proje bağlantıları) köy sayfalarından çıktı; "Eski adı" etiketi ve hakkında bilgi bulunmayan yerlerin satırları da kalktı. Köyler halkın kullandığı öbür adla aranınca yine bulunur.
- Kaynak artık yalnız belediye sitesi değil. Yeni yerler: Osmaniye camisi (tescil) ve orman yürüyüşü, Orhaniye Deliçay vadisi, Gözede Göz Dede mezarı, Şevketiye ve Sayfiye yaylaları, Kozluören ören yeri, Nüzhetiye eski yerleşimi, Şükraniye Kazancı geçidi, Derekızık Roma yolu ve başkaları. Rivayetler rivayet diye yazıldı.
- Kaynaklar: turkhaber.com/wiki (Raif Kaplanoğlu), kestelyore.com, doksanucmuhacirleri.org, kulturportali.gov.tr, rota.bursa.com.tr, en/tr.wikipedia, wikiloc arama özetleri, yenidonem.com.tr, yenirota.com.
- Fotoğraflar: fotograf.bursa.com.tr ve rota.bursa.com.tr (Bursa Büyükşehir Belediyesi) — site, kaynak gösterilerek kullanıma izin veriyor; fotoğrafın altında kaynak yazılır. Çalışırken adresinden yüklenir, depoya konmaz.
- Fotoğrafı bulunmayan yerde harita yerine o yere özgü çizilmiş bir manzara durur; başka yerin fotoğrafı konmaz. "Haritada olmayan yerler" bölümü kaldırıldı.
- Haberde "Sesli dinle" ve yazı boyutu düğmeleri başlığın hemen altındadır; büyük yazıda ekranın dışına kaymaz (Android denetimi yakaladı).

### K-229 — Her köyün ve mahallenin kendi resmi var ✅
- Kullanıcı isteği: çizilmiş manzara yerine bütün köy ve mahallelerde o yerin gerçek resmi. Serbestçe kullanılabilir yer fotoğrafı bulunmayan 18 yerde köyün uydu görüntüsü durur; altında ne olduğu ve kaynağı yazar.
- Uydu görüntüleri: EOxCloudless 2016 (Sentinel-2), CC BY 4.0, https://cloudless.eox.at — yalnız 2016 katmanı ticari kısıtsızdır, sonraki yıllar CC BY-NC-SA. Konumlar OpenStreetMap'ten; renkler açıldı, biraz keskinleştirildi.
- Gözede: Wikimedia Commons "View of Mount Uludağ from Gözede Village" (Sezenkerem, CC BY-SA 3.0). Turan: Haluk Comertel, CC BY 3.0. Sayfiye: İsmail Gültekin, CC BY 3.0. Lütfiye: Ersel.gunes, kamu malı.
- Bu resimler `composeResources/files/places` altında uygulamayla gelir, internetsiz de görünür.
- Yeni gezi yerleri: Ümitalan meyve bahçeleri (bursavar.com), Seymen Kızılcıklı Boğazı (kestelyore.com). Turan göl ve ova manzarası (fotoğrafın çekildiği sırt). Lütfiye, Yağmurlu ve üç merkez mahallesi için kaynaklı bir gezi yeri bulunamadı.


### K-230 — Baştan sona denetim: eksik hizmetler, pazarlar, toplanma alanları ✅
Kullanıcı isteği (24.12.2026): "uygulamayı baştan sona tara, eksik bilgi var mı bak, diğer belediye uygulamalarıyla karşılaştır".
- **Denetim:** `LiveSiteCheck` belediyenin sayfalarını tek tek okur, uygulamada görünmeyen sözcükleri yazar. Yalnız `KESTELIM_LIVE=<dosya>` verilince çalışır; CI'da siteye istek gitmez.
- **Semt Pazarları:** gün, yer ve yol tarifi. Belediyenin sitesinde yoktur; Bursa Büyükşehir Belediyesi'nin açık verisinden (Bursa Açık Veri Lisansı) okunur, kaynak "Uygulama Hakkında"da yazar. Ana sayfada yalnız pazar günü ve bir gün öncesinde, Hızlı İşlemler'in altında görünür (üstündeyken küçük telefonda Hızlı İşlemler'i ekrandan itiyordu). Verideki "açık/kapalı" bilgisi adlarla çeliştiği için gösterilmez.
- **Toplanma alanları:** belediyenin sayfasında 18 alan var; Büyükşehir'in listesinde olup orada bulunmayanlar ayrı başlıkla eklendi. Eşleştirme ada göre değil, uzaklığa göredir (120 m).
- **Kent Rehberi:** site devletin yeni adresine (bulutkbs.gov.tr) geçmiş; uygulama da geçti.
- **Yeni satırlar:** Sosyal Destek (e-Devlet, sitenin ana sayfasındaki bağlantı), Evlilik, Cenaze ve Asker Aylığı (sitede Başvuru Kılavuzu'nun içindeydi).
- **Banka hesapları:** her banka ayrı kartta, "IBAN'ı kopyala" düğmesiyle. IBAN'ın denetim rakamları tutmazsa kopyalama sunulmaz, sayfa olduğu gibi gösterilir.
- **Nöbetçi zabıta:** belediyenin sayfası boş. Boş sayfa tarayıcıda açılmaz; uygulama bunu söyler ve çağrı merkezini aratır.
- **Arama:** menü, halkın kullandığı sözcüklerle de bulunur ("nikâh", "su kesintisi", "çöp", "iban").
- Su kesintisi servisi (BUSKİ açık verisi) 24.12.2026'da sunucu hatası verdiği için yalnız bağlantı durur.
- **Manşet:** yan tutulan telefonda fotoğraf üstten hizalanır, yüzler kesilmez. **Depremler:** denizdeki depremin yeri okunur yazılır. **Acil hatlar:** cenaze işlemlerine satır eklendi.

### K-231 — Mahalle sayfasında günlük bilgiler ✅
- Mahallenin sayfasında o mahallenin semt pazarı (günüyle) ve en çok beş toplanma alanı (yol tarifiyle) görünür. Kaynak K-230'daki açık veridir; eşleşme yoksa bölüm hiç çıkmaz.
- Serme: coğrafi işaretli Bursa Santa Maria armudu (kureansiklopedi.com, tescil belgesindeki yetiştirme alanı). Esentepe, Yeni Mahalle ve Yağmurlu için kaynaklı yeni bir tarih bilgisi bulunamadı; uydurulmadı.

### K-232 — Arama kişileri ve müdürlükleri de bulur; kaynaklar tek yerde ✅
- Arama kutusu müdürlükleri (sayfası açılır), muhtarları ve telefon rehberindeki kurumları (numarası aranır) bulur. Sitenin kendi araması bunları getirmez.
- Hava, namaz, deprem ekranlarının altındaki "Veri: …" satırları kalktı; bütün kaynaklar bağlantılarıyla "Uygulama Hakkında"dadır. Uydu görüntüsünün altında kısa ad ve lisans kalır, tam metin oradadır (CC BY 4.0).
- "Kestel Hakkında" satırlarında konusuna uygun simge durur.

### K-233 — Her bölüme kendi fotoğrafı, konularına göre galeri, Günün Fotoğrafı ✅
Kullanıcı isteği (24.12.2026): "hep yeni şeyler, görüntüler bul, ekle".
- **Kaynak:** Bursa Büyükşehir Belediyesi Fotoğraf Arşivi (kaynak göstermek koşuluyla açık). Fotoğraflar çalışma anında oradan yüklenir, depoya girmez. Kaynak "Uygulama Hakkında"da ve köy sayfalarında yazar; adı bilinen fotoğrafçı da anılır.
- Köy sayfalarına yeni kareler: Saitabat kanyonu, Geyikli Baba Türbesi, Alaçam sonbaharı, Aksu köy müzesi, Dudaklı Çınarlı Yol, Gölbaşı, Kale, Vani Mehmet Efendi. Şantiye fotoğrafları ve bilgisayar çizimleri alınmadı. İlk fotoğraf büyük, ötekiler ikişerli durur.
- **Galeri:** Doğa, Tarih, Köy yaşamı, Şehir. Belediyenin sitesi yanıt vermese de açılır; sitenin albümü altındadır. Uydu görüntüsü galeriye girmez.
- **Üst fotoğraf** sayfanın konusuna göredir (`bannerOf`): muhtarlıklar köy, pazarlar meydan, acil durum şehir görünümü. Aynı iki fotoğraf her sayfada durmaz.
- **Günün Fotoğrafı:** ana sayfada her gün başka bir kare; herkes aynı günde aynı kareyi görür.

### K-234 — Gezi Rotaları ve Sayılarla Kestel ✅
- **Gezi Rotaları:** uygulamada zaten anlatılan yerlerden beş hazır gün: şelaleler, göl ve çınarlar, çarşıda tarih, tarihî köyler, köy konakları. Her durak köyün sayfasını açar; "Rotayı haritada aç" bütün durakları tek yolda verir. Apple Haritalar durak almadığı için Google Haritalar adresi kullanılır. Narlıdere Kanyonu tehlikeli olduğu için rotaya konmadı.
- Durağın kendi fotoğrafı yoksa köyün gökyüzünden görüntüsü, o da yoksa yalnız numarası görünür; başka yerin fotoğrafı konmaz.
- **Sayılarla Kestel:** "Kestel Hakkında"nın altında 2025 nüfusu (77.374; 38.566 kadın, 38.808 erkek) ve mahalle sayısı. Kaynak: Bursa Büyükşehir Belediyesi açık verisi.
- **Arama:** adı tam tutan sonuç en üstte durur ("aksu" önce köyü, sonra muhtarını ve gezi yerlerini gösterir).

### K-235 — Burası Neresi? ve Gezdiğim Yerler ✅
- "Burası Neresi?" K-243 ile kaldırıldı.
- **Burası Neresi?:** on fotoğraf, dört seçenek. Sorular köy sayfalarındaki gerçek fotoğraflardan üretilir; elle yazılmış bilgi sorusu yoktur. Aynı göleti gösteren Gölbaşı ile Turan bir soruda birlikte çıkmaz. Fotoğraf yüklenmezse soru geçilir. En iyi sonuç telefonda durur.
- **Gezdiğim Yerler:** 35 mahalle ve köyden gidilenler elle işaretlenir; konum okunmaz, hiçbir yere gönderilmez. "Uygulama Hakkında"daki silme düğmesi bunları da siler.

### K-236 — Çarşamba ve Cuma pazarları katlı otoparka taşındı ✅
Kullanıcı bildirdi (24.12.2026). Büyükşehir'in açık verisi hâlâ eski yeri (Eğitim Cad.) verdiği için uygulama yeni yeri yazar: Vani Mehmet Katlı Otopark ve Pazar Alanı (kesteledeger.com). Veri güncellenince oradaki adres geçerli olur. Yeni yerin koordinatı yayımlanmadığı için yol tarifi adresle açılır.

### K-237 — Ulaşım ve Otobüsler ✅
- "Otobüs", "metro" ve "toplu taşıma" aramaları sonuç vermiyordu; belediyenin sayfası da yalnız bir bağlantıydı. Yeni sayfa BursaRay'ı, şehir içi ve çevre hatlarını ve 29 yere giden otobüsleri gösterir. Köyün sayfasında da "Buraya giden otobüsler" vardır; "d19" araması sayfayı bulur. Mahallesini seçenler hattını ana sayfadaki "Mahallem" kartında da görür.
- **Kaynak:** otobusnezaman.com'daki durak listeleri (24.12.2026; site otomatik okumaya izin verir). Köyün içinde durmayan, yalnız yol ayrımından geçen hat yazılmaz. Gölbaşı'na giden hat bulunamadı, bu yüzden orada bölüm çıkmaz.
- Hatların Bursa ucundaki son durağı kaynaklarda çelişkili olduğu için yazılmadı. **Sefer saatleri** sık değiştiği için uygulamada tutulmaz; belediyenin verdiği BursaKart sayfası açılır.

### K-238 — Küçük telefonda büyük yazı ✅
- 54 ekran, 320 dp genişlikte ve %170 yazı boyuyla çizilip tek tek incelendi. Düzeltilenler: Şehitlerimiz'de ay-yıldızın üstüne binen yazı, Semt Pazarları'nda harf harf alt alta düşen "Paz", ortadan bölünen telefon numarası ve tarihler, heceye uymadan kırılan "Kütüphane", "Çarşamba", "Rezervasyon", "Başkan'a Mesaj".
- **Kural:** telefon numarası ve tarih ikiye bölünmez, sığana kadar küçülür (`FitLine`). Dar satırdaki başlık yazı büyütmesini sınırlı alır (`CappedFontScale`); okuma metinleri tam büyür.

### K-239 — Katlı otoparklar ve hastane ✅
- "Otopark" araması boş, "hastane" araması ilgisizdi. Ulaşım sayfasına üç katlı otopark yol tarifiyle eklendi: Vani Mehmet (30.05.2025'te açıldı, 1 Haziran 2026'dan beri ücretli), Ahmet Vefik Paşa Bursa Caddesi (Büyükşehir, 2021) ve Kale Mah. Cuma Cad. No:21. "Hastane" araması Kestel Devlet Hastanesi'ne yol tarifi verir.
- Cuma pazarının Vani Mehmet'teki binada olduğunu Bursa Valiliği'nin açılış haberi de söyler (K-236). Çarşamba pazarının da aynı binada olduğunu proje sahibi doğruladı (24.12.2026). Kaynaklar otoparkın araç sayısında çelişir (264 / 300), bu yüzden sayı yazılmaz.

### K-240 — Ücretsiz Kurslar sayfası ✅
- Hizmetler → Yaşam ve Etkinlik altında: KAGEM (kadınlara özel, 14 yaş üstü, beş kurs) ve Dahi Çocuk Akademisi (7-10 yaş, beş atölye); altında spor tesisleri ve Halk Eğitimi Merkezi. Kaynak: belediyenin 25.09, 21.10 ve 20.12.2026 tarihli haberleri. Akademinin adresi yayımlanmadığı için yazılmadı; kayıt için belediye aranır.
- **Eklenmedi:** Kazancı Mesire Alanı (belediyenin sayfası "sunulmuştur" der ama durumu "planlanan" olarak geçer, görseli çizimdir), Engelsiz Yaşam Merkezi ve Hüma Hatun Akademisi (yalnız çizim, açılış haberi yok).

### K-241 — Baştan sona gözden geçirme ✅
- 55 ekran üç ayrı düzende (320 dp ve %130 yazı, 360 dp ve %120 yazı, İngilizce) çizildi; menüdeki 50 sayfa gerçek içerikle gezildi.
- **Arama kutusu:** hızlı yazınca harfler yer değiştiriyordu ("sahiplen" → "sahipenl"), çünkü yazılan metin ekrana akış üzerinden bir an geç dönüyordu. Metin artık doğrudan tutulur (`WebSearchViewModel.text`). **Kural:** yazı kutusunun değeri `StateFlow`'dan okunmaz.
- **Düzen:** kart fotoğrafları aynı kenar ve köşeyle durur (`cardPhoto`); yol tarifi düğmesi her yerde yeşildir; hata ekranının düğmesi diğerleriyle aynıdır (`LoadError`); alt menünün beş yazısı aynı boydadır; kurumsal sayfaların listeleri ok yerine konusunun simgesini taşır.
- **Büyük yazı:** kelimeler, telefonlar ve mahalle adları ortadan bölünmez; kutular gerekirse bir sütun azalır, hava ve eczane kartları alt alta geçer.
- Salon takvimi yalnız bugünden sonraki kayıtları listeler. Ekranlardaki son kaynak satırları kalktı (hepsi "Uygulama Hakkında"da).

### K-242 — Belediyenin bütün siteleri: destek, istihdam ve spor ✅
- Belediyenin resmî siteleri tek tek gezildi; uygulamada karşılığı olmayan hizmetler eklendi.
- **Destek ve Yardım:** hasta nakil ambulansı, evde sağlık, alışveriş kartı ve gıda, ücretsiz ekmek, Hoş Geldin Bebek, glütensiz gıda kolisi, yaralı sokak hayvanı. Kaynak: belediyenin 2026 haberleri ve 2025 faaliyet raporu (sağlık birimi hattı ve adresi rapordan). Koşulu yazılmayan destek için "arayıp öğrenin" denir, koşul uydurulmaz. e-Devlet başvurusu bu sayfanın içindedir.
- **İstihdam Merkezi:** iş, staj ve işveren başvurusu ile başvuru sorgulama. Formlar T.C. kimlik numarası ve sağlık bilgisi istediği için belediyenin sayfasında açılır; uygulama yalnız neyin hazırlanacağını söyler.
- **Spor:** paket satın alma, üye girişi ve branşların açıklamaları. Kulübün sitesindeki fotoğraflar yapay zekâ üretimi olduğu için alınmadı.
- **Ölü düğmeler:** "Sefer saatlerine bak" ve "Halk Eğitimi Merkezi" adresleri izin listesinde olmadığından hiçbir şey açmıyordu. `ButtonAddressesTest` bundan sonra her düğmenin adresini denetler.
- **Gezilmeyenler:** `rezervasyon`, `sahiplen` ve `kesteledeger.com` robots.txt ile otomatik taramayı istemez. `etkinlik` sitesi sunucu hatası veriyor.

### K-243 — "Burası Neresi?" kaldırıldı ✅
- Fotoğraflı bilgi yarışması belediye uygulamasına yakışmadığı için kullanıcının isteğiyle ana sayfadan, menüden ve aramadan tamamen çıkarıldı. **Kural:** uygulamaya oyun ya da yarışma eklenmez.
- "Gezdiğim Yerler" duruyor.

### K-244 — Çarşamba ve Cuma pazarının yol tarifi ✅
- Adresle arama başka bir pazarı (Pazar günü kurulanı) açıyordu; kullanıcı bildirdi (25.12.2026). İki pazar artık her telefonda Google Haritalar'da "Kestel Pazar Alanı" diye aranır; doğru yerin bu adla çıktığını kullanıcı söyledi. Apple Haritalar adı bilmeyebileceği için iPhone'da da Google açılır. Koordinat bulunursa onun yerine geçer. Adres satırına kullanıcının Google Haritalar'dan gönderdiği sokak eklendi: Vani Sok. Ulaşım sayfasındaki Vani Mehmet otoparkı da aynı yeri açar.

### K-245 — Menü simgeleri: renkli resimler kalıyor ✅
- Çizgi simgeler (Tabler) denendi, renkli iki seçeneği de gösterildi; kullanıcı eski hâlini seçti (26.12.2026). K-218'in renkli resimleri ve kutuların zemini olduğu gibi durur.

### K-246 — Önemli Günler ✅
- Hizmetler → günlük bilgiler altında yeni sayfa: 2027'nin dinî günleri, resmî tatilleri ve emlak vergisi taksit dönemleri. Geçen gün listeden düşer. Bir haftadan az kalan gün ana sayfada tek satır olarak görünür; vergi dönemi yalnız son on gününde görünür.
- **Kaynak:** Diyanet'in 2027 dinî günler ve resmî tatiller listeleri (vakithesaplama.diyanet.gov.tr); emlak vergisi 1319 sayılı kanun, madde 30. İlan ve reklam vergisinin ayı belediyeye göre değiştiği, Kestel'in kendi kurtuluş günü doğrulanamadığı için yazılmadı.
- **Bakım:** 2028 listesi yıl bitmeden `ImportantDays.kt` dosyasına eklenir.
- Kütüphane sayfasının üst fotoğrafı okunamazsa çizim yerine meydan fotoğrafı gösterilir (`Banner.fallback`).

### K-247 — İstek ve şikâyet uygulamanın içinde ✅
Kullanıcı isteği (26.12.2026): vatandaş siteye yönlendirilmesin; önce formu doldursun, telefonuyla fotoğraf ya da video çekip belediyenin resmî adresine göndersin. K-182'nin yalnız siteyi açan ekranı kalktı.
- **Form:** konu, mahalle, yer tarifi, açıklama, ad soyad, isteğe bağlı telefon. T.C. kimlik numarası ve doğum tarihi sorulmaz.
- **Ek:** en çok 5 dosya ve toplam 17 MB (e-posta sunucularının 25 MB sınırı, eklerin kodlanınca büyümesi hesaba katılarak). Video 20 saniyeyle sınırlı. Fotoğraf yeniden kodlanır; konum ve cihaz bilgisi silinir.
- **Gönderim:** mesaj telefonun kendi e-posta uygulamasında alıcısı, konusu ve ekleriyle hazır açılır; kullanıcı orada "Gönder"e basar. Uygulama kendisi hiçbir şey göndermez ve saklamaz, sunucu gerekmez. Adres belediyenin iletişim sayfasındaki `belediye@kestel.bel.tr`dir; ayrı bir ihbar adresi sitede yayımlanmıyor.
- **WhatsApp:** belediyenin hattı metinle açılır; bağlantı dosya taşıyamadığı için fotoğrafı kullanıcı orada ekler.
- **Takip numarası** isteyen için belediyenin kendi formu ekranın altında tek satır olarak durur.
- **Ana sayfa:** "Önemli Günler" satırı Hızlı İşlemler'in altına indi; üstündeyken küçük telefonda onları ekrandan itiyordu (CI'daki emülatör turu yakaladı).
- **Mezar Yeri Sorgulama:** Büyükşehir'in e-Devlet'teki sayfası; Kütahya ve Alanya belediyelerinin uygulamalarındaki vefat hizmetlerinden esinlenildi.
- **Fotoğraf:** Ümitalan'ın yer fotoğrafı Büyükşehir'in arşivinde bulundu.

### K-248 — Güncel fotoğraflar, önizlemede fotoğraf/video düğmeleri ✅
- **Eski fotoğraf yok:** kullanıcı eski dönemin fotoğraflarını istemedi. Dosyaların içindeki çekim tarihine bakıldı; 2008–2017 arası olanlar (Ümitalan parkı, Kestel Parkı, Gölbaşı ve Saitabat'ın eskileri, 2014 metro hattı …) çıkarıldı. Güncel karşılığı bulunmadığı için iki istisna kaldı: Barakfakih Tarihî Konak (2010) ve Babasultan Çınarı (2013).
- **Eski başkanların dönemi yok:** Büyükşehir haberlerinden yalnızca Nisan 2024 sonrası alınır.
- **Yeni kapaklar:** Şükraniye/Kazancı (belediyenin ana sayfası), Narlıdere ve Nüzhetiye (aradaki vadi, Büyükşehir haberi, Mart 2026), Ahmet Vefik Paşa (Aile Parkı, Eylül 2026), Çataltepe (muhtarlık), Yeni Mahalle (minibüs durağı).
- **Uydu görüntüsü kalan yerler:** Seymen, Yağmurlu, Osmaniye, Orhaniye, Burhaniye, Erdoğan, Gölcük, Kayacık, Soğuksu, Şevketiye, Ümitalan, Esentepe. Güncel ve izinli fotoğraf bulunamadı; bulunanlar şantiye, moloz sahası, ziyaret fotoğrafı ya da izinsiz kullanılamayan kişisel fotoğraflar.
- **Tarayıcı önizlemesi:** fotoğraf çek, video çek ve galeriden seç düğmeleri tarayıcının dosya seçicisiyle çalışır.
- **Canlı kamera eklenmedi:** Büyükşehir şehir kameralarını KVKK duyurusu üzerine 24.06.2026'da kapattı; Kestel Belediyesi'nin herkese açık yayını yok.

### K-249 — E-posta düğmesi ve fotoğrafsız köylerin kapağı ✅
- **E-posta:** tarayıcı önizlemesinde "E-postayla gönder" boş sekme açıyordu (`mailto:` bağlantısı başka bir sayfanın içinde çalışmıyor). Artık hazır mesaj ekranda görünür; "Gmail'de aç" ve "Metni kopyala" düğmeleri vardır, mesajın henüz gönderilmediği yazılır. Telefondaki uygulama kendi e-posta ekranını açar; orada posta uygulaması açılamazsa aynı kutu görünür.
- **Kapaklar:** belediyenin 180 haberi tek tek tarandı. Seymen, Yağmurlu, Osmaniye, Orhaniye, Burhaniye, Erdoğan, Gölcük, Kayacık, Soğuksu, Şevketiye, Ümitalan ve Esentepe için güncel, izinli ve o yere ait bir manzara fotoğrafı bulunamadı; Burhaniye ve Şevketiye'nin haber fotoğrafları kepçe ve şantiye olduğu için kullanılmadı.
- **Yerine:** düz uydu resmi yerine köyün kendi arazisinin Uludağ'a doğru üç boyutlu görünümü. EOxCloudless 2016 görüntüsü (CC BY 4.0) ile Terrain Tiles yükseklik verisinden üretildi. Fotoğraf gibi sunulmaz; altında "üç boyutlu arazi görünümü" yazar, kaynağı Hakkında sayfasındadır. Köyden fotoğraf gelirse onun yerine geçer.

### K-250 — Kent Haritası (CBS) ✅
Kullanıcı isteği (26.12.2026): uygulamada bir CBS bölümü de olsun. Hizmetler'in ilk kutularına eklendi; İmar Durumu "Yaşam ve Etkinlik" altına indi.
- **Ne var:** 37 mahallenin gerçek sınırı, yollar, göletler; açılıp kapanan katmanlar (nöbetçi eczane, toplanma alanı, pazar, cami, okul, sağlık, park, spor, gezi). Mahalleye dokununca yüzölçümü, içindeki yerler ve en yakınlar; noktaya dokununca yol tarifi.
- **Veri:** sınırlar Büyükşehir'in açık verisi (Bursa Açık Veri Lisansı; çevirisi K-252'de düzeltildi); yol, su ve yerler OpenStreetMap (ODbL, haritanın köşesinde ve Hakkında'da yazar). Hepsi uygulamanın içindedir, harita internetsiz açılır. Nöbetçi eczane, toplanma alanı ve pazar canlı kaynaktan gelir.
- **Yenileme:** `CityMapData.kt` elle yazılmaz; Aralık 2026 verisinden üretildi.
- **Konum izni istenmez** (K-195); "en yakın" seçilen mahalleden kuş uçuşu ölçülür.
- **Resmî sorgular:** imar durumu belediyenin KEOS'unda, parsel TKGM'de açılır. Uygulama imar bilgisi üretmez; "bilgi içindir" uyarısı vardır.
- **Sonraki adım (belediyenin verisiyle):** imar planı katmanı, altyapı ve kazı çalışmaları, şikâyetin haritada işaretlenmesi, yönetim panelinde şikâyet yoğunluğu.
- Büyükşehir'in su kesintisi servisi boş döndüğü için eklenmedi.

### K-251 — Sokaklar, arama ve şikâyette haritadan işaretleme ✅
- **Kent Haritası:** 322 isimli sokak (OpenStreetMap) yaklaşınca görünür. Arama kutusu mahalle, sokak ve yerleri bulur; seçilen, haritanın ortasına gelir.
- **İstek ve Şikâyet:** "Haritada işaretle" ile yer haritaya dokunarak seçilir. Konum izni istenmez. Mahalle kendiliğinden dolar; mesaja noktanın Google Haritalar bağlantısı eklenir. İşaret zorunlu değildir, saklanmaz.
- **Sınır:** OpenStreetMap'te her sokak yoktur; bulunamazsa yer tarifi elle yazılır.

### K-252 — Haritadaki okullar, camiler, sağlık yerleri ve sınır düzeltmesi ✅
Kullanıcı isteği (26.12.2026): köyler dahil bütün okullar, camiler, sağlık ocakları ve hastaneler haritada olsun.
- **Sınır düzeltmesi:** Büyükşehir'in mahalle sınırı dosyası kendini EPSG:2320 diye tanıtır, oysa koordinatları EPSG:5254'tür. Sınırlar 180 m güneyde duruyordu. Resmî adresi bilinen 44 noktanın 30'u doğru mahalledeydi, şimdi 43'ü (kalan biri sınırın hemen dışında). Pazar verisi gerçekten 2320'dir, ona dokunulmadı.
- **Okullar:** yerleri her okulun kendi MEB sitesindeki haritadan; MEB sitesi bulunamayan altısı OpenStreetMap ve Overture'dan.
- **Sağlık:** Kestel Devlet Hastanesi ve 5 aile sağlığı merkezi (OpenStreetMap, Overture, merkezlerin ve sağlık rehberlerinin sayfaları).
- **Camiler:** OpenStreetMap ve Overture; adlar İlçe Müftülüğü'nün listesiyle karşılaştırıldı. Burhaniye, Gölcük, Kayacık ve Nüzhetiye'nin yeri uydu görüntüsünden bulundu.
- **Konmayanlar:** Gözede, Serme, Kozluören, Dudaklı ve Narlıdere ilkokulları (açık olduklarını gösteren güncel MEB sayfası bulunamadı); Gölbaşı camisi (yeri kesin değil).

### K-253 — Tek kent haritası, web'e giden Kent Rehberi kalktı ✅
Kullanıcı isteği (26.12.2026): birden fazla "Kent Rehberi" vardı, ikisi web'e atıyordu.
- Ana sayfadaki kutu artık uygulamadaki Kent Haritası'nı açar. Hizmetler'deki ve haritanın altındaki dış bağlantılar kaldırıldı.
- Belediye sayfalarının içindeki Kent Rehberi bağlantıları da uygulamadaki haritaya gider. Aramada "kent rehberi" yazan haritayı bulur.
- Harita açılırken okul, cami ve sağlık noktaları da görünür.

### K-254 — Harita baştan yapıldı ✅
Kullanıcı isteği (26.12.2026): yakınlaştırmak zordu; Google Haritalar gibi kullanışlı ve profesyonel olsun.
- **Kullanım:** harita tam ekran. Parmakla kaydırınca akıp gider; iki parmak, çift dokunma, çift dokunup sürükleme, + ve − ile yakınlaşır. Üstte arama ve yer türleri, altta yukarı çekilen bilgi kartı var. Boş bir yere basılı tutunca "Sorun bildir" o noktayı şikâyet formuna taşır.
- **Zemin:** 12.738 bina, ara sokaklar, park, orman, su, demiryolu ve arazi gölgesi. Kareler hâlinde arka planda çizilir (`MapTiles`); harita kayarken yalnızca hazır resimler taşınır.
- **Veri:** `files/city/base.txt` ve `relief.jpg`. OpenStreetMap ve Microsoft ML Buildings (ODbL), ESA WorldCover (CC BY 4.0), Terrain Tiles. Uygulamanın içindedir, internetsiz açılır; kaynaklar Hakkında'da yazar.
- **Yeni noktalar:** resmî kurumlar, BursaRay istasyonu, otobüs durakları.
- **Çarşamba ve Cuma pazarı:** yeni yerin koordinatı yayımlanmadığı için Vani Sokak üzerinde "yeri yaklaşık" notuyla durur; yol tarifi Google'daki "Kestel Pazar Alanı"na gider.
- **Diğer ekranlar:** eczane, pazar, toplanma alanı ve mahalle sayfalarından "Haritada göster" bu haritayı açar.
- **Konum izni istenmez** (K-195).

### K-255 — Yönetim panelinde şikâyet haritası ✅
Kullanıcı isteği (26.12.2026): kapsamlı ve profesyonel bir şikâyet haritası.
- **Ekran:** `/complaints/map`. Üç görünüm: noktalar (yakın olanlar sayıyla toplanır), yoğunluk, mahalleler. Durum, konu, öncelik, birim, mahalle ve tarih süzgeçleri; özet sayılar, kayıt listesi, mahalle sıralaması. İşarete tıklayınca kayıtlar listede açılır, oradan kaydın kendisine gidilir.
- **Erişilebilirlik:** durumlar renk ve şekille ayrılır (üçgen, daire, kare); haritadaki her şey listede ve tabloda da vardır; harita klavyeyle gezilir.
- **API:** `GET /admin/complaint-reports/map`. Yetki gelen kutusuyla aynıdır (birim personeli yalnızca kendi birimini görür). Açıklama metni ve vatandaş bilgisi dönmez; incelemedeki, gizlenen ve birleştirilen kayıtlar çıkmaz. En çok 5.000 kayıt; fazlası varsa ekranda yazar.
- **Harita verisi:** mobil haritanın aynısı; `node scripts/admin-map-data.mjs` ile kopyalanır.
- **Sınır:** mobil uygulama şikâyeti şu an e-postayla gönderiyor. Panel haritası, API bir sunucuda çalışıp uygulama ona bağlanınca dolar.

### K-256 — Başvurularım ✅
Neden: istek ve şikâyet gönderildikten sonra vatandaşın elinde hiçbir iz kalmıyordu.
- **Liste:** belediyeye yazılan her mesaj tarihiyle durur; kaç gündür cevap beklediği yazar, 30 günü geçince kırmızı olur (3071 sayılı Kanun, md. 7).
- **İşlemler:** "Sonucunu e-postayla sor" hazır bir hatırlatma mesajı açar; belediyeyi ara; haritada göster; sonuçlandı olarak işaretle; listeden sil.
- **Gizlilik:** konu, mahalle, yer ve açıklama yalnız telefonda durur. Ad, telefon numarası ve fotoğraflar kaydedilmez. Hakkında'daki "verileri sil" bunu da siler.
- **Sınır:** uygulama mesajın gerçekten gönderildiğini ve belediyenin cevabını göremez; ekranda böyle yazar, sonucu kullanıcı işaretler.
- **Yeri:** yan menü, arama ve İstek ve Şikâyet sayfasının üstü.

### K-257 — Sunucu paketlerinde güvenlik düzeltmesi ✅
- `mysql2` 3.27.0'a sabitlendi (`package.json` → `overrides`; yüksek önemde SQL enjeksiyonu uyarısı, prisma aracının alt paketi). Yüksek önemde açık kalmadı.
- `bullmq` içindeki orta önemde uyarılar duruyor: düzeltme büyük sürüm geçişi ister.
- `staff-admin.int.spec.ts`: ara sıra 401 veren test, saniye sınırına bağlı olmaktan çıkarıldı.

### K-258 — Ramazan imsakiyesi ve iftar sayacı ✅
- **Namaz Vakitleri:** "Ramazan imsakiyesi" sekmesi ayın bütün günlerini imsak ve iftarla listeler; satıra dokununca altı vakit açılır. Vakitler Diyanet'in Kestel tablosundandır; hicri ayı da oradan okunur, tarih elle yazılmaz.
- **Ramazan günlerinde:** ana sayfa ve vakit ekranı iftara kalan süreyi gösterir.

### K-259 — Önemli günlerde uygulamanın görünümü değişir ✅
Kullanıcı isteği (28.12.2026): 29 Ekim'de fonda Türk bayrağı gibi, önemli günlerde tema değişsin.
- **Bayrak:** 18 Mart, 23 Nisan, 19 Mayıs, 15 Temmuz, 30 Ağustos, 28-29 Ekim. **10 Kasım:** koyu renk, yarıya inmiş bayrak. **Ramazan, kandiller, bayramlar, yılbaşı:** kendi sahneleri.
- **Nasıl:** ana sayfanın üstünde günün sahnesi ve kutlaması; üst çubuk, menü ve seçili sekme günün rengini alır. Ertesi gün kendiliğinden kalkar. Sahneler kodla çizilir (`OccasionLook.kt`), internet istemez; bayrak Türk Bayrağı Kanunu'nun ölçülerindedir.
- **Deneme:** Önemli Günler'deki "Uygulamadaki görünümü" düğmesi o günün hâlini hemen açar.
- **Her yıl bakım:** dinî günler `ImportantDays` listesinden gelir; liste şu an 2027'yi kapsar.

### K-260 — Köy fotoğrafları, Narlıdere Şelalesi, Erdoğan Göleti ✅
Kullanıcı isteği (28.12.2026): kapaklardaki uydu görüntülerinin yerine gerçek fotoğraf; Narlıdere Şelalesi gezilecek yerlere, Narlıdere'nin kapağı değişsin.
- **Yeni kapaklar:** Erdoğan (gölet), Narlıdere (şelalenin çevresindeki dere), Çataltepe (köy manzarası, Eylül 2026 haberi), Osmaniye (köyün üstünden geçen yürüyüş, Aralık 2025), Orhaniye (Deliçay Şelalesi, 2016), Şevketiye (Uludağ yürüyüşü, 2018), Esentepe (konutlar ve cami), Kayacık ve Gölcük (Eylül 2026, dört köyün yollarından; haber hangi köy olduğunu yazmıyor, fotoğrafın altında böyle yazar).
- **Kaldırılanlar (kullanıcı isteği):** Aksu müzesinin içindeki yatak, oda, sofra ve eski fotoğraf kareleri; Çataltepe muhtarlık binası.
- **Narlıdere Şelalesi:** köylüler Haziran 2026'da yüzme, piknik, kamp ve gezi için girişin yasak olduğunu duyurdu (Bursa Hakimiyet, 08.06.2026). Yer bilgisi ve yol tarifi var, uyarı da yazar; bu yüzden Şelaleler Rotası'na konmadı.
- **İzin:** Kamping Türkiye, Bursa Hakimiyet, Kestel Online, Bursada Bugün, Yeni Dönem, Gezgin Aile, Uludağ Dağcılık Spor Kulübü ve Esentepe Konutları fotoğrafları sitelerinden yüklenir, adları altında yazar; depoya konmaz. `TODO(İZİN)`: yayımdan önce bu sitelerden izin alınmalı.
- **Hâlâ uydu görüntüsü olanlar:** Seymen, Ümitalan, Yağmurlu, Burhaniye, Soğuksu. Bulunan kareler elendi: tanınan kişiler, inşaat, ya da başka köy (Soğuksu diye çıkan havadan görüntü Keles ilçesinden).

### K-261 — Günlük kaynak kontrolü ✅
Kullanıcı isteği (28.12.2026): uygulamadaki bilgiler kendiliğinden güncel kalsın.
- **Güncelleme zaten uygulamada:** nöbetçi eczane, haber, duyuru, hava, namaz, deprem gibi bilgiler sayfa açılınca kaynağından okunur; depoya veri yazan bir otomasyon gerekmez.
- **Kontrol:** `.github/workflows/sources.yml` her gün 10.17 ve 16.43'te uygulamanın kendi koduyla (`DailySourceCheck`) 16 bilgiyi ve köy fotoğraflarını okur. Okunamayan 20 saniye sonra yeniden denenir.
- **Haber verme:** sorun varsa GitHub'da tek bir kayıt (issue) açar; düzelince kapatır. Kodda ve içerikte hiçbir şey değiştirmez.
- **Eczane listesi:** devletin listesi bazen öğlene kadar yayımlanmıyor (28.12.2026'da 11.40'ta yoktu); bu yüzden yalnız öğleden sonra şarttır.
- **Bakılmayanlar:** robots.txt'i programlara kapalı olan `sahiplen.kestel.bel.tr` ve `kesteledeger.com`; kütüphane kataloğu.
- **Başlaması için:** GitHub zamanlı işleri yalnız ana daldaki dosyadan çalıştırır; dosya `main`'e alınmalıdır.

### K-262 — Belediyenin güncel (mavi) logosu ✅
Kullanıcı isteği (28.12.2026): uygulama logosu belediyenin yenilenen logosu olsun.
- **Kaynak:** belediyenin kendi sayfası, `https://www.kestel.bel.tr/sayfa/logo` (900×900 PNG). 2026'nın 29 Ekim duyurusunda da aynı mavi logo var; yeşil olan eskiydi.
- **Değişenler:** uygulama içi logo, Android simgesi, iOS simgesi ve açılış ekranı. Android'in tek renkli temalı simgesi (kale çizimi) aynı kaldı.
- K-196'daki yayın kapısı sürer: yazılı izin yok, mağazaya gönderilmez.

## K-263 — Kent haritası: ulaşım ve park katmanları kalktı, okullar ve gezi yerleri tamamlandı (28 Aralık 2026)

- **Kalkan katmanlar (kullanıcı isteği):** Ulaşım gereksiz bulundu. Parkların tam ve adlı bir listesi hiçbir resmî kaynakta yok; yarım liste yerine katman kaldırıldı.
- **Okullar:** İl Millî Eğitim'in resmî okul listesi ve MEB'in özel okul listesiyle tek tek karşılaştırıldı; eksik köy okulları, Kız Anadolu İHL, BİLSEM, RAM ve özel anaokulları eklendi. Aynı binadaki okullar tek işarettir.
- **İbadet:** cemevi ve bir Kur'an kursu eklendi, müftülük listesiyle karşılaştırıldı. Mandıras Camii'nin ve Gölbaşı camisinin yeri doğrulanamadığı için konmadı.
- **Gezi:** 4 yerden 34 yere çıktı; kartında rehberdeki bilgisi ve mahalle sayfası var.
- **Yaklaşık işaret:** kesin noktası olmayan yerin kartı bunu söyler ve yol tarifi yeri adıyla arar. Yeri hiç doğrulanamayan (Baydın ve Çelebi yaylaları, Aceli Konağı, Aktaş Tepe, Göz Dede) haritaya konmadı.

## K-264 — Kalan köylerin kapakları gerçek fotoğraf oldu (28 Aralık 2026)

Kullanıcı isteği: Burhaniye, Gölcük, Seymen, Soğuksu, Ümitalan ve Lütfiye'ye manzara fotoğrafı; Yeni Mahalle'de minibüs durağı, Ahmet Vefik Paşa'da parkta gezen başkan görünmesin.
- **Köyün kendisi:** Soğuksu (köy ve tarlaları, Bursaport, 2024), Seymen (Seymen ile Erdoğan arasındaki çayırlar ve buğday tarlaları, Bursada Bugün, 2019).
- **Köyün çevresi:** Gölcük (dört köyün arasındaki vadi, Bursa Hakimiyet, Eylül 2026), Burhaniye (köye 1,4 km uzaktaki dere, Wikimedia Commons, Kasım 2026, uygulamanın içinde).
- **Köyün ürünü:** Lütfiye (ahududu, Ağustos 2025; eski köy fotoğrafı ikinci sırada), Ümitalan (Gürsu ve Kestel yamaçlarında çiçek açan şeftali, Mart 2026). Bu iki fotoğrafın çekildiği köyü haberler yazmıyor; altyazı da köyün adını vermiyor.
- **Yağmurlu:** kendi fotoğrafı bulunamadı; 3 km ötedeki komşu Seymen'in tarlaları, altında böyle yazar.
- **Yeni Mahalle:** Naim Süleymanoğlu Parkı'nın havadan görünüşü (Kestel Online, 2021). **Ahmet Vefik Paşa:** Meydan Kestel (belediyenin sitesi; OpenStreetMap'te bu mahallenin içinde).
- **Kaldırılanlar:** bu yedi yerin uydu ve üç boyutlu arazi görüntüleri. Elenenler: kişilerin öne çıktığı kareler, inşaat, Aile Parkı'nın bilgisayar çizimleri, Gölcük'ün orman yangını.
- **İzin:** K-260'taki gibi; listeye Bursaport ve Şehir Medya (İHA) eklendi. `TODO(İZİN)`.

## K-265 — Uludağ'ın dört buzul gölü (28 Aralık 2026)

Kullanıcı isteği: Kara Göl, Aynalı Göl, Buzlu Göl ve Kilimli Göl gezilecek yerlere fotoğraflarıyla eklensin.
- **Nerede:** Alaçam sayfasında dört ayrı yer, Kestel'i Keşfet'te dört kart, Rotalar'da "Uludağ'ın Buzul Gölleri", kent haritasında dört işaret. Eski tek satırlık "Buzul Gölleri" kalktı.
- **Düzeltme:** eski metin "krater gölü" diyordu; Jeoloji Mühendisleri Odası'na göre Uludağ volkanik değildir, göller buzul aşındırmasıyla oluşmuştur (Anadolu Ajansı, 10.08.2026).
- **Fotoğraflar:** Anadolu Ajansı, Türkiye Today, Ağustos 2026. Haber hangi karenin hangi göl olduğunu tek tek yazmıyor. Kara, Aynalı ve Kilimli, OpenStreetMap'teki kıyı biçimlerinden tanındı; Buzlu, uydu görüntüsündeki yeri (taşlık yamacın dibi) ve elemeyle. `TODO(İZİN)`: K-260 listesine eklendi.
- **Yükseklikler:** Kara 2.270, Aynalı 2.310, Kilimli 2.330, Buzlu 2.390 m; kaynaklar küçük farklar verdiği için "yaklaşık" yazar.
- **Yol tarifi:** kent haritasında kesin noktası olan yerlerde artık adla aramak yerine o noktaya gider.

### K-266 — Uygulamanın sağlamlığı: çökmesin, donmasın, siteleri yormasın ✅
Kullanıcı isteği (28 Aralık): "10 binlerce kişi kullanabilir bu uygulamayı, çökmemesi lazım".
- **Bozuk sayfa testi** (`BrokenPagesTest`): 21 örnek sayfa 12'şer kez rastgele bozulup (yarım, karışık, tekrarlı) bütün ekranların okuyucularına verilir. Uygulama ne kapanmalı ne donmalı. Bulduğu hata: kapanmamış binlerce etiketli sayfa uygulamayı dakikalarca oyalıyordu; artık milisaniyeler.
- **Yoğunluk:** site "çok istek var" ya da "hizmet veremiyorum" derse o site istediği süre kadar, yoksa en az 30 saniye rahat bırakılır; süreye rastgele pay eklenir ki binlerce telefon aynı saniyede geri dönmesin. Aynı sayfayı aynı anda isteyen iki ekran siteye tek kez sorar.
- **Telefonun saati yanlışsa:** ileri tarihli kayıt "taze" sayılmaz (haftalar önceki nöbetçi eczane gösterilebilirdi); saat geri alınınca istekler günlerce beklemez.
- **Dolu telefon:** kayıt yazılamazsa sayfa yine gösterilir. **Dev sayfa:** 8 MB üstü okunmaz. **Dev fotoğraf:** en çok 3072 piksel açılır (48 megapiksellik dosya küçük telefonda uygulamayı kapatırdı).
- **Hızlı yazma:** arama kutularında ve şikâyet formunda harfler yer değiştiriyordu ("yeni mhallea"); metin artık kutunun kendisinde durur (`TypedText.kt`).
- **Sınır:** uygulama bilgiyi doğrudan belediyenin sitelerinden okur; kalabalıkta hız o sunuculara bağlıdır. Canlı sitelere yük testi yapılmadı. Gerçek yayında araya kendi sunucumuzun önbelleği konmalı.

### K-267 — Yönetim paneli: yeni görünüm, çalışan ana sayfa, doğru sıralı gelen kutusu ✅
Kullanıcı isteği (28 Aralık): "yönetim panelini geliştir", "10 binlerce kişi kullanabilir".
- **Renk:** panel, uygulamanın lacivert ve turkuazına geçti (yeşil tema kalktı). Sol menü lacivert. Kontrast testi açık ve koyu temada geçiyor.
- **Ana sayfa:** sık yapılan işler (role göre), cevap süresi en yakın beş iş, son 30 günün konu ve mahalle dağılımı, çözülen ve süresinde cevap oranı eklendi. Bu bölümlerden biri okunamazsa yalnız o bölüm bunu söyler.
- **Denetim kayıtları** İngilizce işlem kodu yerine Türkçe yazıyla gösterilir; işlem ve kayıt türü listeden seçilir. Sunucunun yazdığı her kodun Türkçesi olduğunu bir test denetler.
- **Üst arama:** şikâyetle çalışan roller her ekrandan takip numarası ya da konuyla arar.
- **Hata — gelen kutusu sırası:** liste yalnız son cevap gününe göre sıralanıyordu; kayıt arttıkça ilk sayfalar yıllar önce kapanmış işlerle dolardı. Artık önce açık işler (süresi en yakın olan üstte), sonra bitenler (en yeni üstte). Sayfalar arasında boşluk ya da tekrar olmadığı gerçek veritabanında denendi.
- **Hata — "Bildirim durduruldu" yazısı** sayfa yenilenince görünmeden kayboluyordu; düzeltildi.

### K-268 — Ana sayfa: hızlı işlemler daha yukarıda, yarım satır yok ✅
- **Hava ve namaz yan yana:** nöbetçi eczane listesi okunamadığında hava kartı tek başına koca satırı kaplıyordu; yanına sıradaki namaz vakti gelir. Eczane okunduğunda düzen eskisi gibidir.
- **Küçük telefon:** kısa ekranlarda (700 dp altı) haber fotoğrafı alçalır; hızlı işlemler ekranın üstüne yaklaşır.
- **Pazar ve önemli gün** iki ayrı kart yerine tek kartta iki satır.
- **İletişim** sekmesi Belediyemiz ile aynı fotoğrafı gösteriyordu; artık kendi fotoğrafı var.

## K-269 — Okulu olmayan köyler, yarım kalan başvuru ve telefonda panel süzgeci (28 Aralık 2026)

- **Köy okulları:** Osmaniye’nin okulu öğrenci kalmayınca kapandı, bina kadın derneğine verildi (Kestel Kaymakamlığı, 2016). Saitabat’ta eğitim tesisi yok, öğrenciler Kestel’e taşınıyor (belediyenin 2021 imar planı raporu). Orhaniye için açık okul kaydı bulunamadı. Belediyenin öbür imar raporlarına göre Kozluören ve Sayfiye’nin öğrencileri Kestel’e, Şevketiye’ninkiler Ümitalan’a taşınıyor; Serme’de ilkokul kullanılmıyor (anaokulu açık). Orhaniye, Osmaniye, Burhaniye, Kayacık ve Soğuksu planlarında ilkokul alanı ayrılmış, ama açık okul kaydı yok. Kapalı okul haritaya açık okul gibi konmaz.
- **Mahalle kartı:** mahallede okul, sağlık yeri ya da eczane yoksa en yakını uzaklığıyla gösterilir. Uzaklık köyün camisinden ölçülür; etiket çoğu köyde ormanın içindedir.
- **Yarım kalan başvuru** telefonda durur, form yeniden açılınca geri gelir. Ad, telefon ve fotoğraf saklanmaz.
- **Nöbetçi eczane listesi okunamazsa** eczaneleri harita uygulamasında arama seçeneği de çıkar.
- **Panel:** telefonda önce liste gelir, süzgeçler bir düğmenin altındadır.

## K-270 — Köy değil mahalle; sağlık evleri; haritada mantık düzeltmeleri (28 Aralık 2026)

- **Mahalle:** ilçe büyükşehir sınırında olduğu için metinler "mahalle" der. "Köy" yalnızca tarih anlatımında (vakıf köyü, derbent köyü) ve özel adlarda (Aksu Köy Müzesi, Köy Pınarı) kalır.
- **Sağlık evleri:** İl Sağlık Müdürlüğü’nün listesindeki dokuz sağlık evi eklendi: Aksu, Babasultan, Derekızık, Erdoğan, Gölcük, Kozluören, Narlıdere, Şevketiye, Ümitalan. Açık adresleri yayımlanmamış; işaret yaklaşıktır, yol tarifi adıyla arar.
- **Camiler:** müftülük listesindeki mahalle camilerinin hepsi haritada; Gölbaşı camisinin ve Mandıras Camii’nin yeri hâlâ bilinmiyor.
- **Adlar:** belediyenin muhtarlık listesine göre Turan → Turanköy, Şükraniye → Kazancı. Telefonda eski adla kayıtlı seçimler yeni ada çevrilir.
- **Sınırdaki yerler** tanındıkları mahallede görünür: Saitabat Şelalesi Derekızık’ta, Narlıdere Şelalesi Dudaklı’da görünüyordu.
- **Çataltepe** 3 değil 6 km’dir (okulların resmî sayfaları).

## K-271 — Yol gösterici: “Ne Yapmam Gerekiyor?” ve “Kestelim’e Sor” (28 Aralık 2026)

- **Rehber** birime göre değil, yaşanan duruma göre düzenlenir (örnek: Singapur’un LifeSG uygulaması): evlilik, bebek, vefat, ev alma, taşınma, inşaat, iş yeri, hasta yakını, destek, asker ailesi, iş arama, hayvan, mahalle sorunu, kesinti, afet. Her konuda sıralı adımlar, gereken belgeler ve doğru sayfa vardır; hazırlanan belgeler işaretlenir ve yalnızca telefonda durur.
- **Bilgi kaynağı:** belediyenin evlilik, cenaze, asker aylığı ve destek sayfaları; adres (20 iş günü) ve doğum (30 gün) için nvi.gov.tr; emlak vergisi bildirimi için 1319 sayılı Kanun, madde 23. Belediyenin belge listesi yayımlamadığı işlerde liste uydurulmaz, “belediyeye sorun” denir.
- **Kestelim’e Sor** serbest sohbet değildir; dil modeli ve sunucu yoktur. Soru telefonda anahtar sözcüklerle eşleştirilir, telefondan çıkmaz ve saklanmaz. Nöbetçi eczane, hava, namaz vakti, pazar, muhtar, rehber numarası, okul/cami/sağlık yeri ve gezi yerleri uygulamanın kendi verisinden yanıtlanır.
- **Bilmediğini söyler:** eşleşme yoksa en yakın menü satırlarını ve çağrı merkezini gösterir. Yangın, kalp krizi, gaz kokusu, ısırık gibi sorularda önce 112/187 ve ilk yapılacak yazılır.
- **Ölçü:** `AskTest` gündelik soruların doğru yere gittiğini sınar; yeni bir yanlış yanıt bulunduğunda önce oraya eklenir.

## K-272 — Kestelim’e Sor genişledi, sohbet baloncuğu, büyük yazı (28 Aralık 2026)

- **Konu kitabı (`AskBook`):** belediyeyle ilgili işler 11 başlıkta toplanır: iş yeri, vergi, imar, yardım, aile, zabıta, temizlik, ulaşım, hayvan, haklar, kültür. Yanıtlar koşulu, süreyi, belgeyi ve başvuru yerini söyler. Ne soracağını bilmeyen konulara göz atabilir; her yanıtın altında aynı konudan yeni sorular durur.
- **Kaynak:** belediyenin kendi yönetmelikleri (sosyal yardım, zabıta, temizlik, park, veteriner, imar) ile mevzuat.gov.tr’deki 2005/9207 sayılı ruhsat yönetmeliği ve 1319, 2464, 2942, 3071, 3194, 4736, 4982, 5199, 5216, 5326, 5393, 5957, 6306 sayılı kanunlar. Her yıl değişen ücret ve ceza tutarı yazılmaz. Resmî sayfada bulunmayan bilgi uydurulmaz; kimin bildiği söylenir. Mevzuat değişince bu dosya elden geçirilir.
- **Yalnız yan sözcük yetmez:** kitapta bir konunun seçilmesi için ana sözcük gerekir; yoksa ilgisiz sorular da bir yanıta takılıyordu.
- **Baloncuk:** “Kestelim’e Sor” ana sayfanın ortasındaki karttan çıktı; beş ana sekmede sağ altta yuvarlak düğmedir. Aşağı kaydırınca çekilir, yukarı kaydırınca döner. İç sayfalarda yoktur, çünkü oradaki düğmelerin üstüne gelir.
- **En büyük yazı, en dar telefon:** yazı, ekran eninin taşıyabildiği kadar büyür (320 dp’de yaklaşık 1,5 kat). Önce sözcükler ortadan bölünüyor, telefon numaralarının sonu kesiliyordu.
- **`EveryScreenTest`** uygulamanın bütün ekranlarını tek tek açar; `KESTELIM_SHOTS` ile resimlerini de çizer.

## K-273 — Kestelim’e Sor: gündelik hiçbir soru yanıtsız kalmasın (28 Aralık 2026)

- **Kaynak:** vatandaşın kendi soru listesi ile başka şehirlerin asistanlarında ve 311 hatlarında en çok sorulanlar (Atlanta, Toronto, Chicago, Cincinnati; Hollanda’da Gem; Berlin; Melikgazi ve Fatih): toplanmayan çöp, yol, lamba, park eden araç, gürültü, kayıp eşya, taşınma, kimlik, çalışma saati, talep takibi.
- **Yeni konular:** son ödeme tarihleri, makbuz, imar durumu, talep takibi, çalışma saatleri, tesisler, parklar, yaşlılar, şiddet ve evsizlik, kar, su baskını, sokak lambası, stant ve çekim izni, kurban, kayıp hayvan, bütçe, personel alımı.
- **Belediyenin olmayan işler** (tapu, trafik cezası, SGK, okul kaydı, seçim, noter) için de kime gidileceği söylenir.
- **Talep numarası sorgulanmaz:** uygulama belediyenin kayıt sistemine bağlı değildir; bunu açıkça söyler.
- **Çalışma saati** belediyenin evlilik işlemleri sayfasındaki mesai saatidir (08.00–12.00, 13.00–17.00). İlan ve reklam vergisinin yıllık dönemi yayımlanmadığı için tarih verilmez (2464, madde 16).
- **Sokak lambası** elektrik dağıtım şirketinindir (Genel Aydınlatma Yönetmeliği); parkın içindeki belediyeye bildirilir.
- **Ölçü:** `nothingOrdinaryStaysUnanswered` yaklaşık 140 gündelik soruyu dener. Anlamsız veya belediyeyle ilgisiz soruya yine “bilmiyorum” denir.

## K-274 — Yönetim paneli uygulamayla aynı görünümde, yalnız açık temada (28 Aralık 2026)

- **Kullanıcı isteği:** panel uygulamanın arayüzüne benzesin, koyu tema olmasın, arka plan ve yazı tipi uygulamadaki gibi olsun.
- **Tema:** koyu renkler kaldırıldı; cihaz koyu temada olsa da panel açık kalır (`contrast.test.ts` bunu da denetler).
- **Görünüm:** `KestelWebColors` renkleri, uygulamanın sayfa zemini, beyaz ve yumuşak gölgeli kartlar, lacivert üst çubuk, ana sayfada renkli kutular.
- **Yazı tipi:** PT Sans, dosyalar değiştirilmeden panelin kendisinden sunulur (SIL OFL, K-189).
- **Amblem:** panelin işareti bilerek belediyenin amblemi değildir (yazılı izin yok).

## K-275 — Ana ekranda her mahalleden bir kare, fotoğraf altında künye yok (28 Aralık 2026)

- **Kullanıcı isteği:** ana ekrandaki dört Alaçam manzarası azalsın, başka mahalleler görünsün; fotoğrafın altında çekenin adı yazmasın.
- **Ana ekran:** 14 ayrı mahalleden birer kare; Alaçam’dan yalnız Kara Göl.
- **Aksu:** Büyükşehir’in Mayıs 2026 arşivinden yeşil pencereli eski ev ile çınarlı, çeşmeli meydan eklendi. Hamamın, caminin, han kapısının ve köprünün güncel fotoğrafı bulunamadı; bulunanlar 2012–2020 arasına ait olduğundan kullanılmadı.
- **Künyeler:** özgür lisanslı (CC BY, CC BY-SA) fotoğraflar çekenin anılmasını şart koşar. Adlar fotoğrafın altından kalktı, “Uygulama Hakkında” sayfasındaki tek listede durur. `PlacePagesTest` lisanslı her fotoğrafın listede olduğunu denetler.

## K-276 — Uygulamadaki her şey panelde: “Uygulama içeriği” (28 Aralık 2026)

- **Kullanıcı isteği:** uygulamada olan her şey yönetim panelinde de olsun, eksik kalmasın.
- **Tek modül:** kendi tablosu olmayan bütün içerik `app_content_items` tablosunda, 18 bölümde durur: Kestelim’e Sor, yaşam rehberi, mahalleler, gezilecek yerler, rotalar, fotoğraflar, destekler, kurslar, istihdam, otobüsler, önemli günler ve belediyenin sitesinden okunan bölümler (spor, salon, proje, sahiplendirme, yönetim, şehitler, SSS). Ayrı ayrı modül yazılmadı: hepsinin alanı aynı.
- **Başlangıç kaydı:** `apps/api/prisma/seed/app-content.json`, uygulamanın kendi listelerinden `PanelContentTest` ile üretilir; uygulama değişip dosya değişmezse test düşer. `npm run app-content:seed -w apps/api` yalnız eksikleri ekler, panelde değiştirilen kaydın üstüne yazmaz; panelde silinen hazır kaydı geri getirir, bu yüzden silmek yerine gizlemek gerekir.
- **Eksik kalmama güvencesi:** `app-content.test.ts` uygulamanın bütün ekranlarını (`Routes`) panelin ekranlarıyla karşılaştırır; uygulamaya yeni ekran eklenip panelde karşılığı yazılmazsa test düşer.
- **Güvenlik:** düğme adresi yalnız `https`, `tel:`, uygulama ekranı (`w/…`) veya `pay` olabilir; fotoğraf yalnız `https`. Kaynak ve kontrol günü zorunludur, her değişiklik denetim kaydına düşer.
- **Henüz yok:** uygulama `GET /app-content` ucunu okumuyor, kendi içindeki metinleri gösteriyor; panelin sunucusu kurulunca bağlanacak.

## K-277 — Güvenlik gözden geçirmesi: uygulama ve panel (28 Aralık 2026)

- **Kullanıcı isteği:** uygulamada ve panelde kişisel bilgiler çalınmasın.
- **Panel, eklenen:** her yanıta özel `nonce` taşıyan Content-Security-Policy (sayfaya sızan bir betik çalışmaz), HSTS, `Cross-Origin-Opener-Policy`, `Referrer-Policy: same-origin` (şikâyet adresi başka siteye gitmez). `security.e2e.ts` bütün ekranları bu kurallarla açar ve sokulan bir betiğin çalışmadığını sınar. Sayfalar bu yüzden derlemede değil, istek geldiğinde üretilir.
- **Uygulama, eklenen:** belediyeye gönderilen fotoğraf ve videoların geçici kopyaları bir gün sonra açılışta silinir; önce kalıyordu.
- **Zaten olan:** uygulama T.C. kimlik no, şifre ve konum istemez; ad ve telefon saklanmaz; yalnız HTTPS ve yalnız tanınan siteler; yedeğe veri çıkmaz; fotoğraftan çekildiği yer silinir (videodan silinmez). Panelde argon2id, iki adımlı giriş, hesap kilidi, HttpOnly/SameSite=Strict çerez, CSRF denetimi, rol ve birim yetkisi, denetim kaydı.
- **Bilinen, açık:** `bullmq` altındaki `cron-parser` ve `semver` için orta düzey iki uyarı (hizmet aksatma). Düzeltme büyük sürüm geçişi ister.
- **Yayından önce gereken:** sunucunun güvenli kurulması, bağımsız sızma testi, KVKK aydınlatma metni ve veri sorumlusu kararı.

## K-278 — Panelde resimler, yerler, duyurular, etkinlikler (28 Aralık 2026)

- **Kullanıcı isteği:** uygulamanın son hâlinde ne varsa resimleriyle panelde olsun.
- **Resim alanı:** duyuru, etkinlik, yer ve muhtar kayıtlarına resim adresi eklendi. Yalnız `https` adresi veya uygulamayla gelen `places/…jpg` dosyası kabul edilir.
- **Yeni bölümler:** haber, imar planı, ihale, video ve sayfa “Uygulama içeriği” altındadır.
- **Aktarma:** `PanelSiteTest` belediyenin sitesinden okunanları bir dosyaya yazar, `site-content:import` bunu veritabanına ekler. Dosyada gerçek ad ve numaralar bulunduğu için açık depoya konmaz; belediyenin fotoğrafları da depoya konmaz, adresinden gösterilir.

## K-279 — Başvuru doğrudan panele düşer (28 Aralık 2026)

- **Kullanıcı isteği:** şikâyet için e-posta uygulaması açılmasın, başvuru doğrudan yönetim paneline düşsün.
- **Üyelik istenmez:** `POST /complaints/guest`. Ad ve telefon doğrulanmamıştır, panel bunu yazar; aynı numaralı bir hesaba asla bağlanmaz.
- **Anahtar:** uygulama her başvuru için rastgele bir UUID üretir. Bağlantı koptuğunda aynı anahtarla yinelenir, ikinci kayıt açılmaz; durum da yalnız bununla okunur. Sunucu anahtarın yalnız SHA-256 özetini saklar.
- **Dosyalar:** fotoğrafla birlikte kısa video da gider. Videonun `udta`, `meta`, `uuid` kutuları boşaltılır; çekildiği yer silinir, video yeniden kodlanmaz.
- **Kötüye kullanım:** dosya okunmadan önce adres sınırı ve 20 MB denetimi, telefon başına günlük sınır, metin denetimi ve virüs taraması (var olan düzen).
- **Uygulama:** sunucu adresi verilmişse ilk düğme “Belediyeye gönder”dir; takip numarası, durum ve belediyenin yanıtı “Başvurularım”da görünür. E-posta ve WhatsApp ikinci yol olarak kalır. Adres `.invalid` ise (bugünkü sürümler) yalnız o iki yol görünür.
- **Yayından önce gereken:** sunucu, KVKK aydınlatma metni (`TODO(HUKUK)`) ve hangi konunun hangi müdürlüğe gideceğinin panelden seçilmesi.

## K-280 — Açılış canlandırması (28 Aralık 2026)

- **Kullanıcı isteği:** Yenişehir Belediyesi uygulamasındaki gibi bir giriş efekti, Kestel için.
- **Sahne:** Kestel Kalesi yerden yükselir, surlar açılır, arkada Uludağ, ağaçlar ve bayrak çıkar; “Kestelim” harf harf düşer, altına “Uludağ’ın eteğinde” yazılır. 2,7 saniye. Çizim özgündür, başka uygulamadan parça alınmadı.
- **Teknik:** tamamı vektördür (`Opening.kt`, `OpeningArt.kt`), resim ve ek yazı tipi yüklenmez. Harf çizgileri Baloo 2 ve Dancing Script’ten (OFL 1.1).
- **Bekletmez:** dokununca geçer. Telefonda “hareketi azalt” açıksa yalnız bitmiş resim kısa süre görünür. “Hemşehri uygulaması” yazısı durur.

## K-281 — Klavye kapanır, üstünde boşluk kalmaz (28 Aralık 2026)

- **Kullanıcı bildirimi (iPhone):** klavye kapatılamıyor; yazı alanı ile klavye arasında tıklanmayan bir boşluk kalıyor.
- **Neden:** iPhone klavyesinde kapatma tuşu yoktur ve uygulama da kapatmıyordu. Boşluk, klavyenin örttüğü alt menünün payının ikinci kez eklenmesiydi.
- **Çözüm (`WebFrame`, bütün sayfalar):** alanın dışına dokunmak veya sayfayı kaydırmak klavyeyi kapatır; “Kestelim’e Sor”da soru gönderilince de kapanır. Alt menünün payı klavye payından düşülür.

## K-282 — İstek ve şikâyet önce fotoğrafla başlar (29 Aralık 2026)

- **Kullanıcı isteği:** Yenişehir Belediyesi uygulamasındaki “Çek Gönder” düzeni.
- **Üç adım:** fotoğraf veya video → konu, yer ve açıklama → ad, telefon ve KVKK onayı. Fotoğrafsız da ilerlenir. SMS kodu istenmez: bunun için sunucu ve SMS hizmeti gerekir, varmış gibi gösterilmez.

## K-283 — Bütün eczaneler ve ana sayfada nöbetçi eczane (29 Aralık 2026)

- **Kullanıcı isteği:** eczaneler liste hâlinde görünsün.
- **Kaynak:** Kestel sınırları içindeki 21 eczane OpenStreetMap’ten (`Pharmacies.kt`); nöbetçi olan günlük listeden gelir ve listede işaretlenir. Günün listesi yayımlanmadan nöbetçi kartı görünmez.

## K-284 — Keşfet ve yer listeleri (29 Aralık 2026)

- **Keşfet sekmesi:** eczane, gezilecek yer, okul, sağlık, cami, spor ve toplanma alanı sayıları; her biri aranabilen listeye, oradan haritaya ve yol tarifine gider.
- **Uzaklık:** seçilen mahalleden, yoksa Kestel merkezden kuş uçuşu ölçülür. Uygulama konum izni istemez (K-195).

## K-285 — Yeni ana sayfa düzeni (29 Aralık 2026)

- **Kullanıcı isteği:** düzen Yenişehir uygulamasındaki gibi olsun; renk, logo ve altyapı Kestelim’in kalsın. Çizimler özgündür, o uygulamadan parça alınmadı.
- **Baş bölüm:** gökyüzü Kestel’in o saatteki havasını gösterir (güneş, bulut, yağmur, kar, sis, gece). Ortada Kestel Kalesi durur: alçak ve düz sur, tuğla şeritler, yuvarlak burçlar. “Hareketi azalt” açıksa yağmur ve kar durur.
- **Alt çubuk:** Ana Sayfa, Keşfet, Bildir (+), Hizmetler, Belediyemiz. “+” “Ne yapmak istiyorsunuz?” sayfasını açar. Haberler ana sayfadan ve yan menüden açılır.
- **Simgeler:** ince çizgi (Lucide, ISC); yalnız eczanenin E’si ve sosyal medya logoları renkli. Uygulamanın kendi simgesi değişmedi.

## K-286 — Harita Bursa’ya ve Türkiye’ye açılır (29 Aralık 2026)

- **Kullanıcı isteği:** harita yalnız Kestel’i göstermesin; uzaklaştıkça ilçeler, Bursa ve Türkiye görünsün.
- **Veri:** `wide.txt` (ilçe ve il sınırları, denizler, göller, ana yollar, 166 yer adı) ve iki orman resmi, toplam 280 KB; uygulamayla gelir, internet istemez. OpenStreetMap (ODbL), Natural Earth (kamu malı), ESA WorldCover (CC BY 4.0).
- **Sınır:** sokak, bina ve yerler yalnız Kestel içinde ayrıntılıdır; çevrede ana yollar ve yer adları vardır.

## K-287 — Kale gerçeğine benzer (29 Aralık 2026)

- **Kullanıcı bildirimi:** kale çizimi şatoya benzemiş; düz bir kale olsun.
- **Çözüm:** ana sayfadaki ve açılıştaki kale, gerçek surun fotoğraflarına bakılarak yeniden çizildi: uzun, alçak, düz duvar; tuğla şeritler; duvardan az yüksek yuvarlak burçlar. Fotoğraf kopyalanmadı.

## K-288 — Ana sayfa ferahladı (29 Aralık 2026)

- **Kullanıcı bildirimi:** ana sayfa çok sıkışık.
- **Çözüm:** kenar payı 20 dp, kutular 62 dp kare, bölüm başlıkları aralıklı büyük harf. Üstte yalnız nöbetçi eczane (ve varsa deprem) kartı durur; namaz vakti ve yaklaşan günler duyuruların altına indi.

## K-289 — Üst bölüm kaydırırken yukarıda kalır (29 Aralık 2026)

- **Kullanıcı isteği:** sayfa aşağı inerken resim yukarıda kalsın (Yenişehir uygulamasındaki gibi).
- **Çözüm:** ana sayfanın başı listeden çıktı, üstünde durur. Sayfa kaydıkça küçülür; kale alt kenarda kalır, resim koyulaşır, büyük yazıların yerine logo + hava + düğmeler gelir. Aynı anda yalnız bir yazı takımı ekrandadır (ekran okuyucu düğmeleri iki kez okumasın).
- **Harita:** ince orman resminin dışında kaba resim sürer; Bursa'nın güneyindeki düz çizgi kalktı.
- **Test notu:** Skiko testinde parmak hareketi "Unconfined" kuyrukta çalışır; ilk kez okunan bir yazı kendini bekler ve test donar. Telefonda dokunma ana iş parçacığından gelir. Test bu yüzden yazıları önceden okur.
- **Aynı gün düzeltildi:** yalnız gökyüzü kesiliyor, kale aynı boyda kalıp yazıların arkasına giriyordu. Artık dağ, evler ve kale sayfa kaydıkça alt kenara doğru %46'ya küçülür, renkler sona doğru koyulaşır; en küçük hâlde kale yazı ile düğmelerin arasındaki boşluktadır (hava sözcüğü orada yalnız ekran okuyucuya söylenir). Öteki sekmelerin başında da küçük kale vardır.

## K-290 — Bulunulan yere göre uzaklık (29 Aralık 2026)
Kullanıcı isteği (29.12.2026): "uygulama içinde anlık konumu görsün, ona göre eczanelere uzaklığı, nerede olduğun, kaç m olduğu hepsi detaylı yazsın". K-195'in "uygulama konum istemez" kararının yerine geçer.
- **Ne zaman:** eczane, okul, cami gibi bir liste ya da Nöbetçi Eczaneler açılınca telefonun kendi izin sorusu çıkar; açılışta çıkmaz (K-065). Yalnız ekran açıkken bakılır, arka planda bakılmaz. Ana sayfa soru sormaz, izin varsa nöbetçi eczanenin uzaklığını yazar.
- **Gizlilik:** konum belleğin dışına çıkmaz: kaydedilmez, gönderilmez. Yalnız "açık/kapalı" tercihi saklanır.
- **Ekran:** en yakın önce, "EN YAKIN" etiketi, sağda uzaklık; başlıkta konum ve liste/harita düğmeleri; dokununca adres, uzaklık, yaklaşık yürüme süresi, yol tarifi ve telefon. Kent haritasında mavi nokta ve konum düğmesi.
- **İzin verilmezse** uzaklıklar eskisi gibi seçili mahalleye ya da merkeze göredir. Uzaklıklar kuş uçuşudur; yürüme süresi 1,3 katı yol ve dakikada 75 m ile hesaplanır, 3 km'den uzakta yazılmaz.

## K-291 — Nöbetçi eczane Eczacı Odası'ndan; sade açılış (29 Aralık 2026)
Kullanıcı isteği (29.12.2026): "eczane odasına gitsin, oradan çeksin, sürekli nöbetçi eczane gözüksün". 29 Aralık öğleden sonra ikinci kaynak o günün listesini hâlâ yayımlamamıştı.
- **Kaynak:** önce `beo.org.tr/nobetci-eczaneler`. robots.txt sayfaya izin veriyor ve sayfa dürüst kimlikle okunuyor (daha önce alınan 403 kalkmış). Okunamazsa ya da şu an hakkında bir şey söylemiyorsa Eczane Adresi sorulur.
- **Yenileme:** nöbetçi, hava ve namaz vakti ekran açıkken 15 dakikada bir, uygulamaya dönünce de okunur; bildirimler açıksa arka plandaki denetim bunları da tazeler. Namaz vakitleri bir aylık gelir, internetsiz de çalışır.
- **Açık:** Oda'dan yazılı izin yok (docs/izin/ECZACI-ODASI-IZIN-TALEBI.md); mağaza yayınından önce alınmalı. Çok kullanıcıda telefonların yerine kendi sunucumuz okumalı.
- **Açılış** ("biraz daha sade, bizimki çok kalın"): tek renk kale, ince harfler, altta el yazısı; dağ, ağaç ve bayrak kalktı.

## K-292 — Kent haritası düzeltildi: pazarlar, binalar, otopark ve akaryakıt (29 Aralık 2026)
Kullanıcı bildirimi: "salı pazarının yeri de yanlış olabilir, kent haritasını iyice düzelt".
- **Pazarlar:** Salı Pazarı, Ahmet Vefik Paşa'daki katlı otoparkın altındaki kapalı alandadır (40.19988, 29.20973); açık veri eski sokağı veriyordu. Çarşamba ve Cuma, Vani Mehmet'teki pazar binasındadır (40.19792, 29.21574). Yerler açılış fotoğrafları ve hava görüntüsüyle bulundu. K-244'ün adla arama ve K-254'ün "sokağın üstünde yaklaşık" çözümü kalktı. Aynı binadaki pazarlar tek işarettir.
- **Binalar:** Microsoft'un Şubat 2026 ayak izleri (ODbL) ile 12.738 yerine 17.488 bina.
- **Yeni türler:** katlı otoparklar ve OpenStreetMap'te adı yazan akaryakıt istasyonları. Mağaza ve bankalar eklenmedi; açık veride çoğu eksik.

## K-293 — Barakfakih, Aksu ve yeni tarihli fotoğraflar (29 Aralık 2026)
- **Barakfakih:** 2010 fotoğrafının yerine yenilenmiş konak; türbe ve meydan çınarı (Commons, Basak, CC BY-SA 4.0, Şubat 2023). Türbenin yeri fotoğrafın koordinatıdır.
- **Aksu:** çeşmenin onarımından önceki çınar fotoğrafları çıktı; yerine Ocak 2022'de çınarın altında çekilen kare geldi. Belediyenin yenilediği meydanın fotoğrafı bulunamadı.
- **Yenileri olmayanlar:** Babasultan Çınarı (2013), Orhaniye Deliçay (2016), Seymen (2019), Şevketiye (2020), Yeni Mahalle (2021).
- **Eklenenler:** Saitabat 2024 ve Kasım 2026, Derekızık Kasım 2026.

## K-294 — Yapılış yılı ve yaş (29 Aralık 2026)
Kullanıcı isteği: "ne zaman yapıldığına, kaç yaşında olduğuna dair bilgiler ver".
- Yer kartında, fotoğrafın altında ve kent haritasında "Yapılışı: 1572 · 454 yıllık" satırı; yaş her yıl kendiliğinden ilerler. Yılı bilinmeyenlerde yüzyıl ya da dönem yazar.
- Kaynağı olmayan yere tarih yazılmaz (Barakfakih Türbesi ve çınarı, Ağlaşan ve Osmaniye camileri, Derekızık manastırı ve çeşmesi).
- Aksu çeşmesi: 1896 (bursadakultur.org, Aksu; II. Abdülhamid dönemi, Vali Münir Paşa). Başka bir yerel kaynağın verdiği 1914 bu dönemle bağdaşmadığından yazılmaz. Dudaklı Çınarı'nın 1.200 yaşı basındandır, ölçüm değildir.

## K-295 — Önümüzdeki günlerin nöbetçi eczaneleri (29 Aralık 2026)
Kullanıcı isteği: "nöbetçi eczane sayfası bu kadarla kalmasın, diğer günlerdeki nöbetçi eczaneleri de getirsin".
- **Kaynak:** Eczacı Odası'nın sayfasındaki herkese açık "Nöbet göster" araması (tarih ve ilçe). Yalnız gün ve Kestel'in numarası gider; kullanıcıya ait hiçbir şey gitmez. robots.txt sayfaya izin verir; kimlik dürüsttür, saniyede en çok bir istek yapılır. Site reddederse bölüm görünmez, zorlanmaz.
- **Ne kadar:** yarından başlayarak en çok yedi gün. Oda listeyi belli bir güne kadar yayımlar; ilk boş günde sorma biter ve listenin son günü ekranda yazar. Yalnız Nöbetçi Eczaneler açılınca sorulur, altı saat saklanır.

## K-296 — Aksu ve Barakfakih fotoğrafları (29 Aralık 2026)
- **Aksu:** kullanıcının verdiği, ulu çınarın tamamını ve onarılmış çeşmeyi gösteren fotoğraf. Kaynağı bursadakultur.org'un Aksu sayfası (site: "Tüm hakları saklıdır"); öteki site fotoğrafları gibi adresinden yüklenir, uygulamaya gömülmez. Mağazaya çıkmadan izni alınmalıdır. TODO(İZİN)
- **Barakfakih:** çınarın yalnız dallarını gösteren fotoğraf kullanıcı isteğiyle kalktı; çınar konağın fotoğrafında görünür.

## K-297 — Bildirimler (29 Aralık 2026)

Kullanıcı: "bildirim sistemi de kuralım içine". K-203'teki tek anahtar bir sayfaya dönüştü (yan menü > Bildirimler).

- **Konular:** haber ve duyurular, etkinlikler, hava uyarıları, önemli günler (açık gelir); nöbetçi eczane ve semt pazarları her gün/hafta geldiği için kapalı gelir, kullanıcı açar. Bildirimlerin tamamı kullanıcı açana dek kapalıdır.
- **Zamanı belli olanlar telefona önceden kurulur:** nöbet başlarken, pazar sabahı 08.30, etkinlikten önceki akşam 18.30, sert havadan önceki akşam 19.30, önemli gün sabahı 09.00, emlak vergisinin bitmesine 3 gün kala. İnternet gerekmez, uygulama kapalıyken de gelir. Uygulama her açıldığında ve arka plan denetiminde plan yenilenir. iOS'ta `UNTimeIntervalNotificationTrigger`, Android'de WorkManager; Android pil tasarrufunda gecikebilir, 4 saatten geç kalan gösterilmez.
- **Hava uyarısı** yalnız kar, fırtına, 15 mm üstü yağış, −5° ve altı ya da 35° ve üstü için; yalnız tahminden.
- Sunucu, hesap, jeton yok; seçimler telefonda kalır. **Belediyenin panelden anlık bildirim göndermesi sunucu, Firebase ve Apple geliştirici hesabı ister** (K-036, K-091, K-145'te hazır, bağlı değil).

## K-298 — Yanlış uzaklık (29 Aralık 2026)

Kullanıcı İzmir'deyken futbol sahası için "400 m" gördü.

- **Neden:** konum bilinmeyince liste uzaklığı Kestel merkeze göre yazıyordu.
- **Çözüm:** konum bilinmeden hiçbir listede uzaklık yazılmaz; "Konumu aç" ya da izin reddedildiyse "Ayarları aç" düğmesi çıkar, ayarlardan dönünce kendiliğinden bakılır. Kent haritası da açılınca izin ister. Kestel dışındaki kullanıcıya merkeze uzaklığı söylenir; harita düğmesi kullanıcıyı ve Kestel'i birlikte gösterir.
- iOS'ta yeni konum alınamazsa telefonun son 10 dakikadaki konumu kullanılır. Önizleme sayfası konuma izin vermez, bunu yazar.

## K-299 — Açılış yeniden (29 Aralık 2026)

Kullanıcı: "çok düz", bayrak dalgalansın, Kestelim yazısı alttan çıksın. K-291'in sade kalesi kaldı; kuleye dalgalanan Türk bayrağı (2893 sayılı Kanun'un ölçüleriyle), iki ton taş ve alttan yaylanarak çıkan harfler eklendi. Süre 3 saniye, dokununca geçilir.

## K-300 — İki nöbet kaynağı da susarsa (29 Aralık 2026)

29 Aralık öğleden sonra eczacı odasının sitesi otomatik okumaya 403 vermeye başladı, yedek kaynak da günün listesini henüz yayımlamamıştı; uygulama "Bugünün listesi henüz gelmedi" dedi.

- Önceki günlerde telefona inen "önümüzdeki günler" listesi (K-295) artık böyle günlerde bugünün nöbetçisi için kullanılır. Hiçbir liste yoksa uygulama yine açıkça "gelmedi" der, tahmin yazmaz.
- 403 aşılmaya çalışılmaz. Kalıcı olursa odadan ya da belediyeden izinli erişim istenmesi gerekir. Günlük denetim (K-261) durumu gösterir.

## K-301 — Spor sahaları ayırt edilsin (29 Aralık 2026)

Kullanıcı: "hangi saha olduğunu anlayabilmem için fotoğraflarını da koy." Kaynakta sekiz sahanın adı yalnız "Futbol sahası", "Halı saha" gibiydi.

- **Ad:** her saha bilinen adıyla ya da yanındaki yerle yazılır. "Kestel İlçe Stadyumu" ve "Mandıras Spor Tesisleri" AFAD toplanma alanı kaydındaki sınırla, ötekiler kent haritasındaki en yakın okul ya da tesisle eşleştirildi.
- **Fotoğraf:** yalnız o sahanın kendisi. Mandıras (belediye, Eylül 2026), Erdoğan (bbursa.com, Ocak 2026), İlçe Stadyumu (belediyenin proje sayfası; dosya 2017 tarihli, daha yenisi bulunamadı). Çalışma sırasında adresinden yüklenir; bbursa.com için yayından önce izin gerekir.
- **Fotoğrafı bulunmayanlar** başka yerin fotoğrafını almaz; futbol ve basketbol için ayrı simge gösterir.
- Belediyenin yeni halı sahaları (Turan, Gölcük, Barakfakih, Ümitalan, Soğuksu, Babasultan ve diğerleri) yer bilgisi bulunamadığından haritada yok.

## K-302 — Salonlar listede, asistan başka günün nöbetçisini de söylüyor (29 Aralık 2026)

- **Spor Tesisleri** "salon" diyordu, listede salon yoktu. Yeri kesin bilinen ikisi eklendi: Olimpik Buz Pateni ve Hokey Salonu (OpenStreetMap), Çilek Sosyal Yaşam Merkezi (Kale Katlı Otopark'ın 2. katı). 15 Temmuz Şehitleri Spor Salonu ile 360 Genç Yaşam Merkezi'nin noktası bulunamadı; adresleri spor merkezleri sayfasında.
- Spor kulübünün tesis fotoğrafları alınmadı: durdukları sitenin robots.txt dosyası otomatik erişimi kapatıyor.
- **Kestelim'e Sor:** "Yarın hangi eczane nöbetçi?" sorusuna bugünün nöbetçisi söyleniyordu. Artık yarın, öbür gün ve gün adları anlaşılır; o günün listesi yoksa açıkça söylenir. Bildirimler ve uzaklıklar için de yanıt var.
- Alt çubukta "Belediyemiz" yazısı kenara değmez.

## K-303 — Nöbet listesi panelden; uygulama önce onu okur (2 Ocak 2027)

Eczacı Odası'nın sitesi 29 Aralık'tan beri uygulamaya 403 veriyor, yedek kaynak da o günden beri liste yayımlamıyor. Engel aşılmaz; nöbet bilgisi başka sitelere bağlı kalmamalı.

- **Panel, "Nöbet listesini yapıştır":** Excel, Word veya PDF'ten kopyalanan aylık liste okunur, önizlenir, tek düğmeyle kaydedilir. Tanınmayan eczane tahmin edilmez, görevliye sorulur; aradaki boş günler söylenir. Her nöbet var olan uçla (`POST /admin/pharmacy-shifts`) ve denetim kaydıyla girer.
- **Panel ana sayfası:** bugün veya sonraki iki gün için nöbetçi girilmemişse uyarır.
- **Uygulama:** sunucu adresi verilmiş sürümlerde önce panelin listesi okunur (`PanelDuty`), yoksa öteki kaynaklar. Bugünkü sürümlerde sunucu adresi yok; panel sunucuya kurulunca devreye girer.
- **Liste hiç alınamazsa** sayfa bunu söyler ve Kestel'deki eczaneleri aramayı, e-Devlet listesini ve haritayı önerir.

## K-304 — Nöbetçi eczane yeniden görünüyor (2 Ocak 2027)

Eczacı Odası'nın sitesi uygulamayı 29 Aralık'tan beri geri çeviriyor (403), yedek kaynağın listesi boştu; sayfa nöbetçi gösteremiyordu.

- **Yeni kaynak:** `visitbursa.org.tr/tr/nobetci-eczaneler`. Oda'nın listesini gün içinde yenileyerek yayımlıyor, robots.txt bu sayfaya izin veriyor. Kestel'in satırları okunur; gün adları sayfanın "Son güncelleme" tarihinden hesaplanır, tarih yoksa liste kullanılmaz.
- **Sıra:** panel → Visit Bursa → Eczacı Odası → Eczane Adresi. Biri boş ya da kapalıysa sıradakine geçilir.
- **Sınırı:** bu sayfa yalnız o günün nöbetçisini verir. Önümüzdeki günler Oda'nın izniyle ya da panele yapıştırılan listeyle gelir.

## K-305 — Kent haritası baştan denetlendi (2 Ocak 2027)

Kullanıcı: "sokaklar caddeler birebir Google Maps'te nasılsa öyle olsun, ne kadar cami okul varsa hepsini ekle." Google'ın harita verisi lisansı gereği kopyalanamaz; yollar Aralık 2026 tarihli açık veriden (OpenStreetMap ve TomTom, Overture Maps, ODbL) yeniden çizildi, uydu görüntüsüyle örnekleme yapılarak karşılaştırıldı.

- **Yollar:** ana ve ara yollar, kavşak bağlantıları ve köy içi yollar yenilendi; yaklaşık 125 km eklendi. Yeni veride Barakfakih yanındaki çevre yolu eksikti, uyduda durduğu için eskisi bırakıldı (testi var). Binalar, sular ve arazi değişmedi.
- **Sokak adları:** 33 ad eklendi (sanayi bölgesinin numaralı caddeleri, Vatan, Şerif Mehmet Cebe, Hakim Aytekin Baysal ve diğerleri).
- **Camiler:** Kestel'in 42 camilik listesiyle tek tek karşılaştırıldı. Mandıras Camii (adresi ve uydudaki kubbesi) ile Gölbaşı Camii (yeri yaklaşık) ve Barakfakih Kız Kur'an Kursu (yaklaşık) eklendi. Her mahallede cami var.
- **Okullar:** Çataltepe Ortaokulu kendi binasına taşındı.
- **Kurumlar:** İtfaiye, Jandarma (yaklaşık), PTT.
- **Konmayanlar:** Musa Fırat Coştun Ortaokulu (yıkılıp yeniden yapılıyor, yeri kaynaklarda yok), KOSGEB Dörteller Camii (yalnız "Ankara Caddesi" yazıyor), 112 istasyonu ve İlçe Sağlık Müdürlüğü (kaynaklar birbirini tutmuyor). İki caminin adı bulunamadı, "Cami" diye duruyor.

## K-306 — Köy eczanesi ve eksik eczaneler (2 Ocak 2027)

Kullanıcı: "sadece Kestel merkezde mi eczane var, köydeki tüm eczaneleri de al." İlçenin eczaneleri izin veren üç rehberle karşılaştırıldı. Listede iki eksik vardı, sayı 21'den 23'e çıktı.

- **Barakfakih Eczanesi** (Odaaltı Sokak No: 16/A) — merkez dışındaki tek eczane. Öteki köy mahallelerinde eczane kaydı bulunamadı; harita oralarda en yakın eczaneyi söylüyor.
- **Kale Eczanesi** (Hafız Hasan Caddesi No: 39/A-B) — merkezde.
- İkisinin adresi ve telefonu biliniyor, kapısının noktası bilinmiyor: haritada yaklaşık duruyorlar, yol tarifi adıyla arıyor.
- Listede ve kartta artık her eczanenin açık adresi yazıyor.
