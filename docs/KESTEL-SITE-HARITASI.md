# www.kestel.bel.tr içerik haritası ve mobil karşılığı (2026-12-21)

Proje sahibi kararı: belediye sitesindeki her içerik mobil uygulamada bulunacak; **düzen birebir aynı olmak zorunda
değil**, ama hiçbir içerik eksik kalmayacak. Bu belge sitenin menüsünden çıkarıldı (tek istek, kayıtlı sayfa);
her başlık için veri alma yolu ve durum yazılıdır. Kaynak kuralları: docs/VERI-KAYNAKLARI.md §8.

Yol türleri: **L** = liste ayrıştırıcı (sunucu HTML), **S** = tek sayfa metni (kısa özet + "Sitede aç"), **D** = dış sistem
(uygulama içinde bağlantı/WebView, veri kopyalanmaz), **A** = zaten uygulamada var.

## Mobil sekmeler (öneri) → site bölümleri
| Sekme | Site bölümü | Yol | Durum |
|---|---|---|---|
| **Ana sayfa** | Haberler, Duyurular, Başkan mesajı, hızlı menü | L | duyuru ayrıştırıcı ✅, haber ⬜ |
| **Belediyemiz** | Kurumsal Yapı `/sayfa/kurumsal-yapi`, Başkan Yardımcıları `/baskanyardimcilari`, Meclis Üyeleri `/meclisuyeleri`, Meclis Kararları `/mecliskararlari`, Encümenler `/encumenler`, Müdürlükler `/mudurlukler`, Eski Başkanlar `/eskibaskanlar`, Organizasyon Şeması `/organizasyonsemasi`, Muhtarlıklar `/muhtarliklar`, Yönetmelikler `/yonetmelikler`, KVKK `/sayfa/kvkk`, Kamu Spotu `/videolar/kamu-spotu/1` | L/S | muhtarlıklar ✅, müdürlük listesi ⬜ (HTML kaydedildi), diğerleri ⬜ |
| **Kestel** | Kestel Hakkında `/sayfa/kestel-hakkinda`, Milletvekillerimiz, Kardeş Şehirlerimiz, Şehitlerimiz, Tarih ve Turizm Haritası, Kestel Rehberi (gezilecek yerler) `/tarihi-merkezler/gezilecek-yerler/2`, Galeri `/sayfa/galeri` | L/S | ⬜ (galeri: fotoğraf hakkı kaydı gerekir) |
| **Güncel** | Haberler `/haberler`, Duyurular `/duyurular`, İhaleler `/ihale-kategorileri`, Nöbetçi Eczaneler, Nöbetçi Zabıta `/sayfa/nobetci-zabita-listesi`, AFAD Toplanma Alanları `/sayfa/afad`, Etkinlikler (kesteledeger.com), Projeler (kesteledeger.com) | L/D | eczane ✅ (A, Eczacı Odası kaynağı), AFAD ✅ (A, elle), diğerleri ⬜ |
| **Planlar ve raporlar** | Faaliyet Raporları, Performans Programı, İmar Planları, Stratejik Planlar, İç Kontrol Uyum Eylem Planları, Kalite Yönetim Sistemi, Başvuru Kılavuzları | L/S (çoğu PDF bağlantısı) | ⬜ |
| **Hizmetler** | Online Ödeme (belediye.gov.tr) **D**, E-İmar **D**, Salon Tahsis **D** (ulakbel), Ulaşım "Bizden Başarı Sizden" abonman **D**, İstihdam **D**, Sahiplen **D** (sahiplen.kestel.bel.tr), İhaleler | D | ⬜ bağlantı kartları; kendi randevu/şikayet modülümüz **A** |
| **İletişim** | Bize Ulaşın `/iletisim`, Bilgi Edinme `/bilgiedinme`, İstek ve Öneri `/istekveoneri` (→ uygulamadaki şikayet/talep modülü), Telefon Rehberi, Yararlı Linkler, SSS `/sss`, WhatsApp hattı (0224 372 10 01) | L/S/A | telefon rehberi ✅, diğerleri ⬜ |

## Notlar
- Dış sistemler (ulakbel, keos, istihdam, sahiplen, belediye.gov.tr ödeme, kesteledeger.com) başka kuruluşların/yazılımların
  işi: uygulama içinde güvenli tarayıcı sekmesiyle açılır, veri çekilmez, ödeme/başvuru bilgisi uygulamadan geçmez.
- Nöbetçi eczane: sitede üçüncü taraf afiş; veri Eczacı Odası kaynağından (VERI-KAYNAKLARI §1).
- Semt pazarı sitede yok; takvim belediyeden alınana kadar uygulamadaki boş durum + `TODO(VERİ)`.
- Haber/duyuru/ihale **tam metni kopyalanmaz** (telif): başlık, tarih, görsel küçük resim, 1–2 cümle özet ve "Sitede oku"
  bağlantısı. Resmî belgeler (PDF) bağlantı olarak açılır.
- Site 2026-12-21'de UTF-8, Bootstrap tabanlı; renkler lacivert `#1a3f6a`, turkuaz `#118a80`, kırmızı `#e41d2d`.

## Uygulama sırası
1. Duyurular + haberler (liste + detay özeti) → ana sayfa ve Güncel sekmesi
2. Müdürlükler, meclis, encümen, başkan yardımcıları (Belediyemiz)
3. Planlar ve raporlar, ihaleler (PDF bağlantı listeleri)
4. Kestel (hakkında, rehber, galeri), Hizmetler bağlantı kartları, SSS/İletişim sayfaları
5. Mobil tema ve menü: site renkleri + yukarıdaki sekme yapısı
