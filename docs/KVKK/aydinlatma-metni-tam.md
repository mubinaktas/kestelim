# Aydınlatma Metni — kapsamlı taslak 2.0 (HUKUKİ İNCELEME İÇİN)

> **Taslak, yayında değil.** Uygulamadaki kısa metin hâlâ [sürüm 1.0](aydinlatma-metni.md)'dır. 1.0 yazıldıktan sonra eklenen
> modüller (şikayet fotoğrafı, kayıp/bulunan, fotoğraf yarışması ve galeri izni, anket, kütüphane, etkinlik hatırlatması) 1.0'da
> yok; bu taslak hepsini kapsar ve KVKK m.10'un istediği başlıkları (veri sorumlusu, amaç, aktarım, toplama yöntemi ve hukuki
> sebep, haklar) içerir. Hukukçu onayından sonra: kısa uygulama metni bundan türetilir, `KVKK_NOTICE_VERSION` mobilde ve API'de
> birlikte **2.0** yapılır (API eski sürümle gelen onayı 409 ile reddeder, uygulama yeniden onay ister). Bu belge tam metin
> olarak "Uygulama hakkında → Aydınlatma metni" bağlantısında ve web'de yayımlanır.
>
> `[…]` ile işaretli yerler `TODO(VERİ)`dir.

---

## KESTELİM Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni

**1. Veri sorumlusu.** [Veri sorumlusunun unvanı — belediye ile sözleşme sonrası T.C. Kestel Belediyesi; öncesinde pilotu
yürüten taraf], [adres], [KEP / e-posta]. Uygulamanın teknik işletmesini veri sorumlusu adına [geliştirici / şirket unvanı]
veri işleyen olarak yürütür.

**2. Hangi verilerinizi işliyoruz?**
- **Kimlik ve iletişim:** ad-soyad, cep telefonu numarası, mahalleniz. T.C. kimlik numaranızı, doğum tarihinizi istemiyoruz.
- **İşlem bilgileri:** aldığınız randevular, kütüphane rezervasyonları ve girişleriniz, etkinlik kayıtlarınız, gönderdiğiniz
  şikayet/talep/öneriler ve belediyeyle yazışmalarınız, memnuniyet puanınız, anket katılımınız.
- **Görsel veriler:** şikayetinize, kayıp/bulunan ilanınıza ya da fotoğraf yarışmasına eklediğiniz fotoğraflar. Fotoğraftaki
  konum (GPS) ve cihaz bilgisini sunucuya kaydetmeden önce sileriz.
- **Konum:** yalnızca siz izin verirseniz ve o anda (ör. şikayetin yerini işaretlemek, size en yakın eczaneyi göstermek).
  Arka planda konum toplamayız. "En yakın eczane" için konumunuz telefonunuzda kalır, bize gönderilmez.
- **Cihaz ve güvenlik:** bildirim için cihaz jetonu, platform ve uygulama sürümü; güvenlik için giriş yaptığınız IP adresi ve
  zaman bilgisi.
- **Paylaşmayı seçtiğiniz veriler:** kayıp/bulunan ilanında isterseniz telefon numaranız; yarışmada fotoğrafçı olarak görünmesini
  istediğiniz ad (takma ad olabilir).

**3. Neden işliyoruz? (amaç)** Belediye hizmetlerine randevu almanız; şikayet ve taleplerinizin ilgili birime ulaşması,
çözülmesi ve size bilgi verilmesi; nöbetçi eczane, pazar, duyuru gibi yerel bilgilerin mahallenize göre gösterilmesi;
istediğiniz bildirimlerin gönderilmesi; hesabınızın ve sistemin güvenliği; hizmet kalitesinin ölçülmesi (kişiyi göstermeyen
toplu raporlar).

**4. Hukuki sebep ve toplama yöntemi.** Verileriniz uygulama üzerinden, sizin girdiğiniz bilgilerle elektronik ortamda toplanır.
[Hukukçu tarafından kesinleştirilecek öneri:] hesap, randevu ve şikayet işlemleri için KVKK m.5/2-c (hizmet ilişkisinin
kurulması ve ifası) ve m.5/2-e (belediyenin hukuki yükümlülükleri); güvenlik kayıtları için m.5/2-f (meşru menfaat);
bildirimler, kayıp/bulunan ilanında telefon paylaşımı ve yarışma fotoğrafının galeride kullanılması için **açık rızanız**.
Açık rıza gerektiren her işlem ayrı ve isteğe bağlıdır; vermemeniz diğer hizmetleri kullanmanızı engellemez.

**5. Kimlere aktarıyoruz?**
- Talebinizle ilgili belediye birimi ve yetkili personel (yalnızca kendi birimine gelen kayıtları görür).
- Giriş kodu için SMS hizmet sağlayıcısı [sağlayıcı adı] (yalnızca telefon numarası ve kod).
- Barındırma ve yedekleme sağlayıcısı [sağlayıcı adı] — Türkiye'deki veri merkezlerinde.
- Bildirim için Google Firebase Cloud Messaging ve Apple Push Notification hizmeti (cihaz jetonu ve bildirim metni; bildirim
  metinleri kişisel bilgi içermez). [Yurt dışına aktarım değerlendirmesi ve dayanağı — KVKK m.9.]
- Yasal zorunluluk hâlinde yetkili kamu kurum ve kuruluşları.
- Herkese açık alanlarda yalnızca sizin seçtikleriniz görünür: onaylanan kayıp/bulunan ilanı (telefon yalnızca giriş yapmış
  kullanıcıya, istenirse), onaylanan yarışma fotoğrafı ve fotoğrafçı adı. Şikayetleriniz herkese açık değildir.

**6. Ne kadar saklıyoruz?** Giriş kodları 24 saat; kayıp/bulunan ilanları en çok 60 gün yayında kalır, kapanınca telefon
silinir. Hesabınızı silerseniz hesabınız hemen kapanır, gelecekteki randevularınız iptal edilir, açık ilan ve yarışma
fotoğraflarınız yayından kalkar; 30 gün sonra kalan kişisel bilgileriniz kalıcı olarak silinir ya da anonim hâle getirilir.
Belediyenin mevzuat gereği tutması gereken şikayet ve randevu kayıtları, sizinle bağı kopartılarak [süre] saklanır.
Ayrıntı: Saklama ve İmha Politikası [bağlantı].

**7. Haklarınız (KVKK m.11).** Verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, amacına uygun kullanılıp
kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik/yanlışsa düzeltilmesini, silinmesini isteme, bunların
aktarılan kişilere bildirilmesini isteme, otomatik analiz sonucu aleyhinize bir sonuca itiraz etme, zarara uğrarsanız
giderilmesini talep etme.
- Uygulamadan hemen yapabilecekleriniz: **Profil → Verilerimi indir**, **Profil → Bilgilerimi düzenle**, **Profil → Bildirim
  tercihleri**, **Profil → Hesabımı sil**.
- Diğer başvurular: [başvuru adresi / KEP / e-posta]; başvurunuz en geç 30 gün içinde ücretsiz yanıtlanır.

**8. Yaş sınırı.** Hesap açmak için 18 yaşını doldurmuş olmanız gerekir (K-014). Girişsiz kullanılan bilgi ekranları (eczane,
pazar, duyuru, acil numaralar) kişisel veri işlemez.

**9. Değişiklikler.** Bu metin değişirse uygulama yeni sürümü gösterir ve onayınızı yeniden ister. Sürüm: 2.0 (taslak),
tarih: [yayın tarihi].

---

## Hukuki inceleme için açık noktalar
1. Veri sorumlusu ve veri işleyen tanımları, belediye ile veri işleme sözleşmesi (DPA).
2. Her süreç için hukuki sebebin kesinleşmesi (envanter §2), özellikle şikayet kayıtları için m.5/2-e dayanağı.
3. FCM/APNs ve hata izleme için yurt dışı aktarım (KVKK m.9, 2024 değişikliği sonrası standart sözleşme yolu).
4. Yarışma fotoğrafının galeri lisansı: hesap silmeyle birlikte bitmesi (K-127 varsayımı) yerinde mi; şartname metni.
5. Şikayet ve randevu kayıtlarının saklama süresi (belediye arşiv mevzuatı).
6. Vatandaş adına personelin girdiği şikayetlerde (telefonla başvuru) aydınlatmanın nasıl yapılacağı (sözlü metin önerisi).
