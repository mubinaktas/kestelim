# Aydınlatma Metni — sürüm 1.0 (TASLAK)

> **Taslak.** Hukuki incelemeden geçmeden yayınlanmaz (docs/KVKK/README.md). Uygulamadaki metin
> `apps/mobile/composeApp/src/commonMain/composeResources/values/strings.xml` içindeki `kvkk_*` satırlarıdır;
> sürüm `KVKK_NOTICE_VERSION` (mobil) ve API'deki `KVKK_NOTICE_VERSION` ortam değişkeniyle **aynı** olmalıdır.
> Metin değişirse: sürümü artır, mobil sabiti ve API değişkenini birlikte güncelle. API, eski sürümle gelen onayı
> `409 KVKK_VERSION_MISMATCH` ile reddeder; uygulama kullanıcıdan güncelleme ister.

## Uygulamada gösterilen metin (1.0)
1. KESTELİM'i kullanırken yalnızca hizmet için gereken bilgileri işleriz.
2. **İşlenen bilgiler:** giriş için cep telefonu numaranız; randevu ve şikayetlerinizde sizi tanımak ve mahallenize özel bilgi
   göstermek için adınız ve mahalleniz; randevu ve şikayet kayıtlarınız; bildirim gönderebilmek için cihaz bilgisi.
   T.C. kimlik numaranız istenmez.
3. **Amaç:** belediye hizmetlerine randevu almanız, şikayet ve taleplerinizi iletip takip etmeniz ve size bilgi verilmesi.
   Konumunuz yalnızca siz izin verirseniz ve kullandığınız anda alınır; arka planda konum toplanmaz.
4. **Saklama:** hesabınızı istediğiniz an Profil bölümünden silebilirsiniz. Silinen hesapların kişisel bilgileri 30 gün
   içinde kalıcı olarak silinir (K-028). Hesap açmak için 18 yaşını doldurmuş olmanız gerekir (K-014).
5. **Haklar:** 6698 sayılı KVKK m.11 — erişme, düzeltme, silme isteme.
6. Pilot notu: veri sorumlusunun adı ve başvuru adresi yayından önce, hukuki incelemeden sonra eklenecektir.

## Yayından önce eksik olanlar — `TODO(VERİ)`
- Veri sorumlusunun kimliği (belediye ile sözleşme sonrası belediye; öncesinde pilotu yürüten taraf) ve başvuru adresi/e-postası.
- Aktarım bilgisi (SMS sağlayıcısı, barındırma sağlayıcısı, Firebase/FCM — yurt dışı aktarım değerlendirmesi).
- Hukuki sebepler (KVKK m.5) ve şikayet kayıtlarının mevzuata göre saklama süresi (belediye ile).
- Açık rıza metinleri (bildirim, konum, fotoğraf) ayrı ve isteğe bağlı olarak.
