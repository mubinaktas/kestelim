# Erişilebilirlik — cihazda elle denetim kontrol listesi

CLAUDE.md §9, §13 (Faz 4 kabulü), §14; K-095, K-139. Otomatik denetim (`./gradlew :composeApp:jvmTest`, `a11y` paketi) her
tıklanabilir öğenin okunacak bir etiketi olduğunu ve en az 48dp × 48dp olduğunu %100 ve %200 yazı boyutunda denetler. Aşağıdakiler
otomatik denetimin **göremediği** şeylerdir ve gerçek cihazda bir kişi tarafından yapılmalıdır (bulut ortamında cihaz/Mac yok, K-022).

Sonuçları her sürümde bu dosyanın altındaki tabloya yazın (tarih, cihaz, işletim sistemi, uygulama sürümü, kişi, sonuç).

## Hazırlık

| Platform | Cihaz | Ayar |
|---|---|---|
| Android | En az: API 24 (Android 7), API 34 ve güncel; 2 GB RAM'li bir telefon; küçük ekran (≤ 5") | TalkBack açık; Ayarlar → Ekran → Yazı tipi boyutu **en büyük** ve Ekran boyutu **en büyük**; Yüksek kontrastlı metin |
| iOS | iOS 15 ve güncel; iPhone SE (küçük ekran) | VoiceOver açık; Erişilebilirlik → Ekran ve Metin Boyutu → **Daha Büyük Metin** en büyük (AX5); Kalın Metin; Hareketi Azalt |
| Her ikisi | Uygulama içi Profil → **Büyük yazı** açık ve kapalı; **Yaşlı modu** açık ve kapalı; açık ve koyu tema | |

## Her ekranda

- [ ] **Odak sırası** okuma sırasıyla aynı: başlık → uyarı bandı → içerik → eylem düğmeleri. Odak gizli/ekran dışı öğeye gitmiyor.
- [ ] **Geri** düğmesi ilk sırada okunuyor, "Geri" diyor; Android sistem geri hareketi ve iOS kenardan kaydırma çalışıyor.
- [ ] Başlıklar "başlık" olarak okunuyor (TalkBack başlıklar arası gezinme / VoiceOver rotor "Başlıklar").
- [ ] Hiçbir düğme yalnızca "düğme" ya da "etiketsiz" diye okunmuyor; ikon düğmeleri ne yaptığını söylüyor.
- [ ] Durumlar yalnızca renkle değil: rozetlerde metin okunuyor (Dolu, Açık, İptal, Giderildi…).
- [ ] Yükleniyor / hata / çevrimdışı bandı ekran okuyucuda duyuluyor; hata ekranında "Tekrar dene" ve "Belediyeyi ara" ulaşılabilir.
- [ ] En büyük yazıda metin kesilmiyor, üst üste binmiyor; yatay kaydırma gerekmiyor (yalnızca fotoğraf şeridi yatay kayar).
- [ ] Ekran döndürülünce (yatay) içerik kaybolmuyor, form alanlarındaki yazı silinmiyor.
- [ ] Koyu temada metin okunuyor (kontrast testi otomatik var, yine de göz kontrolü).

## Ekran bazında

| Ekran | Kontrol |
|---|---|
| Ana sayfa | Manzara galerisi (K-137): fotoğraf başlığı + yer + "Fotoğraf: <ad>" + "1 / N" okunuyor; **Durdur** düğmesi geçişi durduruyor ve "başlat" olarak değişiyor; VoiceOver/TalkBack açıkken kayan fotoğraf odağı kaçırmıyor. Hareketi Azalt açıkken geçiş rahatsız etmiyor. Bugün kartları tek dokunuşla ilgili ekranı açıyor. Yaşlı modunda 4 büyük düğme ilk sırada. |
| Giriş (OTP) | Telefon alanı etiketli; SMS kodu alanı otomatik doldurma (Android SMS / iOS "Mesajlardan") çalışıyor; hata metni okunuyor. |
| Nöbetçi eczane | "Veri tarihi" ve 24 saat uyarısı okunuyor; "Bana en yakın" konum iznini yalnızca dokununca soruyor; reddedince bilgi bandı okunuyor; "Ara" ve "Yol tarifi" telefon/harita uygulamasını açıyor. |
| Semt pazarı | Bugün kartı ve haftalık takvim gün gün okunuyor; iptal/taşınma uyarısı önce okunuyor. |
| Acil numaralar | 112 kutusu ilk sırada; her numara "ara" eylemiyle okunuyor ve arama ekranını açıyor (otomatik aramıyor). |
| Muhtarlar | Arama alanı etiketli; muhtar telefonu tek dokunuşla aranıyor. |
| Duyurular / Etkinlikler | Liste öğesi başlık + tarih + tür olarak tek seferde okunuyor; etkinlikte "Hatırlat" seçenekleri seçili durumu söylüyor; "Takvime ekle" çalışıyor. |
| Randevu | Birim → hizmet → belge → gün → saat adımları; dolu saatler "Dolu" diye okunuyor ve seçilemiyor; onay ekranı özeti okunuyor; karekod ekranında kod metin olarak da okunuyor. |
| Kütüphane | Koltuk haritasında her masa "Masa N, boş/dolu" okunuyor; harita yerine liste ile de seçilebiliyor; giriş karekodu zaman penceresi okunuyor. |
| Şikayet formu | 112 uyarısı ilk okunanlar arasında; kategori, başlık, açıklama alanları etiketli; fotoğraf ekle/kaldır düğmeleri hangi fotoğraf olduğunu söylüyor; gönderim sonrası takip no okunuyor. |
| Şikayet ayrıntısı | Zaman çizelgesi sırayla; 1-5 yıldızlar tek tek "N yıldız" okunuyor; "Yeniden aç" onay soruyor. |
| Harita ve önemli yerler / Çöp günleri / Kesintiler / Anketler | Kategori süzgeç çipleri seçili durumu söylüyor; anket oy pusulasında radyo/onay kutusu ve "en çok N seçim" okunuyor; sonuç çubukları atlanıyor, metin okunuyor. |
| Kayıp ve bulunan | Küçük resimler "Fotoğraf N, büyütmek için dokunun"; tam ekran görünümde "Fotoğrafı kapat" ilk ulaşılan düğme; "Telefonu göster" giriş istiyor. |
| Profil | Dil seçimi ("Dil / Language") okunuyor; bildirim anahtarları açık/kapalı durumunu söylüyor; "Hesabımı sil" ve "Tüm cihazlardan çıkış" onay soruyor. |
| Widget (Android) | Ana ekran widget'ı TalkBack'te okunuyor, dokununca uygulamanın ilgili ekranını açıyor. |

## Performans (2 GB RAM'li Android)

- [ ] Uygulama soğuk açılışı 5 sn'yi geçmiyor; ana sayfa galerisi kaydırırken takılmıyor.
- [ ] Uzun listeler (duyurular, eczaneler, önemli yerler) akıcı kayıyor.
- [ ] Kayıp/bulunan tam ekran fotoğrafta bellek hatası yok; arka plana alıp geri dönünce uygulama yeniden başlamıyor ya da durumu koruyor.

## Sonuçlar

| Tarih | Cihaz / işletim sistemi | Sürüm | Kişi | Sonuç / bulgular |
|---|---|---|---|---|
| — | — | — | — | Henüz yapılmadı (cihaz bekliyor) |
