# Belediye Birim ve Hizmet Envanteri (Taslak)

> CLAUDE.md §13 Faz 0: "hangi birimlerde randevu mantıklı" sorusunun taslak cevabı.
> **Durum:** Müdürlük listesi ve başvuru kılavuzları belediyenin sitesinden okundu (2026-12-07).
> Randevu verilecek hizmetler, süreler ve kapasiteler **varsayımdır**, belediyeyle teyit edilmeden
> production'a girmez (CLAUDE.md §0.2, KARARLAR K-017). Kişi adları (müdür, muhtar) bu belgeye
> bilerek yazılmadı. Faz 1 içe aktarmasında kaynak ve tarihle birlikte alınır.

## 1. Müdürlükler (kaynak: kestel.bel.tr/mudurlukler, 2026-12-07)

Sitede **23 müdürlük** listeleniyor. "Randevu adayı" sütunu bizim varsayımımızdır.

| # | Müdürlük | Vatandaşla yüz yüze iş | Randevu adayı | Şikayet kategorisi eşleşmesi (taslak) |
|---|---|---|---|---|
| 1 | Afet İşleri ve Risk Yönetimi | Az | Hayır | Afet/acil (yönlendirme: 112) |
| 2 | Bilgi İşlem | Yok | Hayır | (Uygulama sorunları, iç kullanım) |
| 3 | Destek Hizmetleri | Az | Hayır | |
| 4 | Emlak ve İstimlak | Var | Evet (aday) | |
| 5 | Fen İşleri | Var | Evet (aday) | Yol/kaldırım, Aydınlatma (belediye yolu) |
| 6 | Gelirler | Çok | **Evet (öncelikli)**: emlak/ÇTV tahakkuk, beyan | |
| 7 | Gençlik ve Spor Hizmetleri | Var | Etkinlik/kurs kaydı (kontenjanlı) | |
| 8 | Hukuk İşleri | Az | Hayır | |
| 9 | İmar ve Şehircilik | Çok | **Evet (öncelikli)**: imar durumu, proje görüşmesi | İmar/ruhsat |
| 10 | İnsan Kaynakları ve Eğitim | Az | Hayır | |
| 11 | Kültür ve Sosyal İşler | Çok | **Evet**: Kütüphane (§3), etkinlik kaydı, nikâh salonu? | |
| 12 | Mali Hizmetler | Az | Hayır | |
| 13 | Muhtarlık İşleri | Var | Hayır (muhtar rehberi bilgi modülü) | |
| 14 | Özel Kalem | Var | "Başkanla görüşme" talebi (belediye karar verir) | Öneri/teşekkür |
| 15 | Park ve Bahçeler | Az | Hayır | Park/bahçe |
| 16 | Sağlık İşleri | Var | Hayır (cenaze/defin: telefonla, §2.2) | |
| 17 | Strateji Geliştirme | Yok | Hayır | |
| 18 | Temizlik İşleri | Az | Hayır | Çöp/temizlik |
| 19 | Ulaşım Hizmetleri | Var | Abonman başvurusu (mevcut sistemde, §4) | Ulaşım |
| 20 | Veteriner İşleri | Var | **Evet (aday)**: sahiplendirme görüşmesi | Sokak hayvanları |
| 21 | Yapı Kontrol | Var | Evet (aday) | İmar/ruhsat (kaçak yapı) |
| 22 | Yazı İşleri | Var | **Evet**: evlendirme (nikâh) başvurusu, asker aile yardımı (§2) | |
| 23 | Zabıta | Var | Evet (aday): ruhsat/denetim görüşmesi | Zabıta (işgal, gürültü) |

**Öneri (Faz 2 pilotu):** 1 birimle başla (CLAUDE.md §16 pilot planı). Aday sıralaması:
Kütüphane (en net talep ve hazır kurallar) → Yazı İşleri/Evlendirme → Gelirler → İmar ve Şehircilik.

## 2. Başvuru kılavuzları (kaynak: kestel.bel.tr/sayfa/basvuru-klavuzlari, 2026-12-07)

Sitede 3 kılavuz var. Belge listeleri sitedeki haliyle özetlendi. Uygulamaya girmeden önce
birimle teyit edilecek (ör. sağlık raporunun geçerlilik süresi sitede yazmıyor).

### 2.1 Evlilik işlemleri: `/sayfa/evlilik-islemleri`
- Belgeler: sağlık raporu (aile hekiminden), 4 vesikalık fotoğraf, kimlik fotokopisi, nüfus cüzdanının aslı
  (sitede "ehliyet, pasaport geçersiz" notu var).
- Nikâhlar hafta içi 08:00–12:00 ve 13:00–17:00 arası. Düğün salonunda kıyılan nikâhta yol ücreti alınıyor.
- Bilgi: çağrı merkezi üzerinden Evlendirme Memurluğu.
- `TODO(VERİ)`: Hangi müdürlüğe bağlı (sitede yazmıyor; genelde Yazı İşleri), randevu süresi, günlük kapasite, ücret tarifesi.

### 2.2 Cenaze işlemleri: `/sayfa/cenaze-islemleri`
- Çağrı merkezi: 08:00–17:00 arası ve 17:00–08:00 arası için **ayrı numaralar** yayımlanmış (VERI-KAYNAKLARI §5).
- Evde ölümde ölüm belgesini Sağlık İşleri Müdürlüğü ekibi evde düzenler; belge düzenlenmeden cenaze taşınmamalı.
- **Karar:** Bu hizmet randevuyla değil telefonla yürür. Uygulamada yalnızca "ara" butonu ve kısa rehber gösterilir
  (hassas içerik; yaşlı kullanıcı; CLAUDE.md §9 "telefonla yol hep açık").

### 2.3 Asker aile yardımı: `/sayfa/asker-ayligi`
- 4109 sayılı Kanun. Başvuru Yazı İşleri Müdürlüğü'ne yapılıyor.
- Belgeler: dilekçe, kimlik, 1 fotoğraf, e-Devlet'ten vukuatlı nüfus kaydı ve yerleşim yeri belgesi, kiradaysa kira kontratı.

## 3. Kütüphane (KARARLAR K-023)
- **Kestel Millet Kütüphanesi**, Kültür (ve Sosyal İşler) Müdürlüğü'ne bağlı (kural sayfasındaki ifade).
- Mevcut iki sistem: Koha katalog/ödünç (`webportal.kestel.bel.tr`) ve ayrı bir masa rezervasyon uygulaması
  (`kutuphane.kestel.bel.tr/rezervasyon`). Ayrıntılar ve kurallar: VERI-KAYNAKLARI §6.1.

## 4. Belediyenin mevcut dijital kanalları (2026-12-07)

KESTELİM bunların yerine geçmeden önce belediyeyle hangisinin taşınacağı, hangisine bağlanılacağı konuşulmalı (CLAUDE.md §8.6).

| Kanal | Adres | Not |
|---|---|---|
| İstek ve öneri formu | `kestel.bel.tr/istekveoneri` | Şikayet modülünün mevcut karşılığı. Kayıtlar nereye düşüyor? `TODO` |
| Bilgi edinme | `kestel.bel.tr/bilgiedinme` | 4982 sayılı Kanun başvuruları; uygulamaya taşınmaz, bağlantı verilir |
| Web başvuru sistemi | `ulakbel.kestel.bel.tr/WebBasvuru/...` | Salon tahsis, başkana mesaj, öğrenci abonman başvurusu. Sağlayıcı/API `TODO` |
| Online ödeme | `canli.belediye.gov.tr` (vpos borç sorgulama) | Kapsam dışı (CLAUDE.md §1); yalnızca bağlantı verilebilir |
| Çağrı merkezi + WhatsApp | Sitede aynı numara | Telefonla randevu/şikayet girişi panelde desteklenecek (CLAUDE.md §9) |
| Kütüphane | §3 | |

## 5. "Doğru kuruma yönlendirme" taslağı (CLAUDE.md §6.4)

Belediyenin sorumluluğunda olmayan konular. Numaralar VERI-KAYNAKLARI §5'teki doğrulama durumuyla kullanılır.

| Konu | Kurum | Numara durumu |
|---|---|---|
| Su, kanalizasyon arızası | BUSKİ (Büyükşehir) | 🟢 Alo 185 (buski.gov.tr) |
| Elektrik arızası/kesinti | UEDAŞ | 🟢 186 (uedas.com.tr) |
| Doğalgaz kaçağı/arızası | Bursagaz | 🔴 `TODO(VERİ)`: site TLS hatası verdi, okunamadı |
| Ana arterler, Büyükşehir yolları, toplu taşıma | Bursa Büyükşehir Belediyesi | 🟡 Belediye rehberindeki santral numarası; Büyükşehir'in kendi sitesinden teyit `TODO` |
| Hayati tehlike (yangın, gaz kaçağı, kaza, suç) | 112 Acil Çağrı Merkezi | 🟢 112 (AFAD Bursa) |
| Kamu kurumu şikayeti | CİMER | Bağlantı verilir (cimer.gov.tr) |

Hangi şikayet kategorisinin hangi birime ve SLA'ya düştüğü belediyeyle netleşecek (CLAUDE.md §19 açık sorular).
