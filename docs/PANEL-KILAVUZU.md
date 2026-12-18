# KESTELİM Yönetim Paneli — Personel Kullanım Kılavuzu (TASLAK)

> **Durum:** Taslak, 2026-12-18. Pilot öncesi belediye personeliyle birlikte okunup düzeltilecek.
> Ekran ve düğme adları paneldeki yazılarla birebir aynıdır (tırnak içinde). Örneklerdeki ad, telefon ve kodlar
> `[ÖRNEK]`tir; gerçek kişiye ait değildir.
> Panel adresi, bilgi işlem destek telefonu ve çalışma saatleri belediyeyle netleşince buraya yazılacak: `TODO(VERİ)`.

---

## 1. Bu kılavuz kimin için?

KESTELİM Yönetim Paneli, belediye personelinin vatandaş uygulamasından gelen randevuları, şikayet ve talepleri ve
uygulamada görünen yerel bilgileri (nöbetçi eczane, semt pazarı, duyuru vb.) yönettiği web sayfasıdır.
Bilgisayarda ya da tablette, güncel bir tarayıcıyla (Chrome, Edge, Firefox, Safari) açılır; kurulum gerekmez.

Panelde **gördüğünüz menü rolünüze göre değişir.** Bu kılavuzda size açık olmayan bölümleri atlayabilirsiniz
(bkz. §4 "Kim neyi görür?").

**Değişmeyen kurallar**
- Hesabınızı kimseyle paylaşmayın. Paneldeki **her işlem kimin yaptığıyla birlikte kaydedilir** ve bu kayıt silinemez.
- Vatandaşın adı, telefonu, adresi kişisel veridir (KVKK). Ekran görüntüsü alıp paylaşmayın, kâğıda yazıp masada bırakmayın.
- Panel **uydurma bilgi kabul etmez**: numara, adres, saat gibi bilgileri yalnızca doğrulanmış kaynaktan girin
  ve kaynağını yazın (§9).
- Uygulamayı kullanamayan vatandaş için **telefonla ve yüz yüze yol hep açıktır**: randevuyu ve şikayeti vatandaş adına
  siz girebilirsiniz (§6.3, §7.5).

---

## 2. İlk giriş

Hesabınızı bilgi işlem birimi (panelde "Yönetici" rolündeki kişi) açar ve size **geçici bir parola** verir.

1. Panel adresini açın. "Personel girişi" ekranında **"E-posta"** ve **"Parola"**yı yazıp **"Devam et"**e basın.
2. **Yeni parola belirleyin.** "Parolanızı değiştirin" ekranında geçici parolayı ve yeni parolanızı iki kez yazın.
   Parola en az 12 karakter olmalı; 16 karakterden kısaysa büyük harf, küçük harf, rakam ve simgeden en az üçünü içermeli.
   Kolay bir yol: üç-dört kelimelik, size özel bir cümle (ör. `[ÖRNEK]` "Çınar altında üç kedi uyur").
3. **İki adımlı doğrulamayı kurun** (zorunlu). Telefonunuza bir doğrulama uygulaması kurun (Google Authenticator,
   Microsoft Authenticator, FreeOTP gibi). Uygulamada "hesap ekle"yi seçip ekrandaki **karekodu** okutun.
   Okutamıyorsanız "Karekodu okutamıyor musunuz?" altındaki anahtarı uygulamaya elle yazın.
   Uygulamanın gösterdiği 6 haneli kodu yazıp **"Doğrulamayı aç"**a basın.
4. **Kurtarma kodlarınızı saklayın.** Ekranda bir kez gösterilen kodları **"Metin dosyası olarak indir"** ile kaydedin
   ya da yazdırıp kilitli bir yerde saklayın. Telefonunuzu kaybederseniz panele bu kodlardan biriyle girersiniz;
   her kod bir kez kullanılır. **"Kodları güvenli bir yere kaydettim"** kutusunu işaretleyip **"Panele geç"**e basın.

### Sonraki girişler
E-posta + parola → **"Devam et"** → telefonunuzdaki uygulamada görünen 6 haneli **"Doğrulama kodu"** → **"Giriş yap"**.
Kod her 30 saniyede yenilenir; kod kabul edilmezse bir sonraki kodu bekleyin.

### Telefonum yanımda değil / kayboldu
- Doğrulama ekranında **"Telefonuma ulaşamıyorum: kurtarma kodu kullan"**ı seçip kurtarma kodlarınızdan birini yazın.
  Giriş yaptıktan sonra **"Hesabım"** ekranından yeni kodlar alın.
- Kurtarma kodunuz da yoksa "Yönetici"ye başvurun: **"İki adımlı doğrulamayı sıfırla"** işlemiyle bir sonraki girişte
  yeniden kurmanızı sağlar.

### Hesabım kilitlendi
Art arda hatalı denemeden sonra hesap bir süre kilitlenir; ekranda kilidin hangi saatte açılacağı yazar. Beklemek
istemiyorsanız "Yönetici" **"Kilidi aç"** ile hemen açabilir.

### Çıkış
İşiniz bitince sağ üstteki **"Çıkış yap"**a basın; özellikle ortak kullanılan bilgisayarlarda. Bir süre işlem
yapmazsanız oturum kendiliğinden kapanır ("Oturumunuzun süresi doldu…"); yeniden giriş yapmanız yeterlidir.

---

## 3. Ekran düzeni

- **Sol menü** üç gruptur: **"İşler"** (randevu, şikayet, kütüphane), **"İçerik"** (vatandaş uygulamasında görünen
  bilgiler), **"Sistem"** (personel, denetim kayıtları, "Hesabım"). Bulunduğunuz bölüm menüde vurgulanır.
- Menünün altında **"Birimleriniz"** kutusu hangi birim(ler)in kayıtlarını gördüğünüzü yazar. "Yönetici" ve
  "Sistem yöneticisi" için burada **"Tüm birimler"** yazar.
- Dar ekranda (telefon, küçük tablet) menü **"Menüyü aç"** düğmesinin altındadır.
- Klavyeyle çalışanlar için: sayfa açılınca ilk **Tab** tuşu **"İçeriğe geç"** bağlantısına gelir; Enter ile menüyü
  atlayıp doğrudan sayfanın içeriğine geçersiniz.
- **Renkli kutular:** mavi bilgi, yeşil başarı, sarı uyarı, kırmızı hatadır. Her kutuda ikon ve yazı da vardır;
  rengi ayırt etmek gerekmez.
- **Geri alınamaz işlemler** (yayınlamak, birleştirmek, kapanış yapmak, bildirim göndermek vb.) her zaman ikinci bir
  onay ister ve onay metni ne olacağını açıkça yazar. Onay metnini okumadan "Evet"e basmayın.

---

## 4. Kim neyi görür?

| Rol (panelde yazan) | Menüde gördükleri | Not |
|---|---|---|
| "Birim personeli" | Ana sayfa, Randevular, Şikayet ve talepler, Hesabım | Yalnızca kendi biriminin kayıtları |
| "Birim müdürü" | Birim personelinin gördükleri | Ek olarak: randevu ayarları (hizmet, plan, kapanış), şikayette moderasyon / öncelik / birleştirme, yanıt şablonu yönetimi |
| "İçerik editörü" | Ana sayfa, İçerik grubunun tamamı, Hesabım | Randevu ve şikayet görmez |
| "Kütüphane görevlisi" | Ana sayfa, Kütüphane, Hesabım | Kendi kütüphane birimi |
| "Yönetici" | Hepsi | Tüm birimler; personel hesapları ve denetim kayıtları; birim ekleme/düzenleme |
| "Sistem yöneticisi" | Hepsi | Yönetici hesaplarını da yönetir |

Menünüzde olmayan bir sayfanın adresini açarsanız **"Bu sayfa için yetkiniz yok"** yazısını görürsünüz. Bir bölüme
erişmeniz gerekiyorsa birim müdürünüze ya da bilgi işlem birimine başvurun. Gizlemek yalnızca düzen içindir;
yetkiyi her işlemde sunucu ayrıca denetler.

---

## 5. Ana sayfa

Günün özeti: seçilen gündeki randevu sayıları, açık şikayetler, **süresi aşılan** şikayetler ve (müdür ve üstü için)
**denetim bekleyen** bildirimler, son 30 günün memnuniyet ortalaması.
- Özetin üstünde kapsam yazar: **"Yalnızca birimleriniz"** ya da **"Tüm birimlerin toplamı"**.
- "İlgilenmeniz gerekenler" altındaki uyarıya tıklayınca ilgili liste o süzgeçle açılır.
- Gün seçiciyle önceki/sonraki güne geçebilirsiniz. Şikayet sayıları her zaman **şu anki** durumu gösterir.
- "İçerik editörü" ana sayfada özet yerine kendi ekranlarına **hızlı erişim** bağlantıları görür.

---

## 6. Randevular

### 6.1 Günün listesi
**"Randevular"** ekranında birim, hizmet ve gün seçip **"Göster"**e basın. Üstte toplam, bekleniyor, geldi, gelmedi ve
iptal sayıları yazar. Durumlar: "Bekleniyor", "Geldi", "Gelmedi", "Vatandaş iptal etti", "Birim iptal etti".
Telefonla alınan randevuların yanında "Telefonla alındı" yazar.

### 6.2 Gelen vatandaşı doğrulama
Vatandaş geldiğinde **"Gelen vatandaşı doğrula"** kutusuna uygulamadaki **karekodu** okutun (karekod okuyucu klavye
gibi yazar) ya da vatandaşın söylediği **6 karakterlik kodu** yazıp **"Doğrula"**ya basın. Randevu "Geldi" olur.
Doğrulama yalnızca randevu gününde yapılır.

- **"Gelmedi"**: randevu saati geçtiği hâlde gelmeyen vatandaş için. Art arda gelmeyen kişiye bir süre yeni randevu
  verilmez; bu yüzden emin olmadan işaretlemeyin.
- **"İptal et"**: birimden kaynaklı iptal (ör. personel izni). **Nedeni vatandaşa bildirilir**, açık ve kibar yazın.

### 6.3 Telefonla / gişede randevu
Uygulamayı kullanamayan vatandaş için **"Telefonla / gişede randevu"**:
1. Hizmeti ve günü seçin; uygun saatler listelenir ("Dolu", "Kapalı", "Geçti" olanlar seçilemez).
2. Saati seçin, vatandaşın **cep telefonunu** yazın. Numara ilk kez kullanılıyorsa **ad soyad** da gerekir.
3. **"Randevuyu oluştur"**. Ekranda çıkan **kodu vatandaşa okuyun**; gelince bu kodla doğrulanır.
Uygulamadaki kurallar (kişi başı randevu sınırı vb.) burada da geçerlidir. Düğmeye iki kez basmak çift randevu açmaz.

### 6.4 Randevu ayarları ("Birim müdürü", "Yönetici")
"Randevular" ekranındaki **"Birim ve hizmet ayarları"** bağlantısıyla açılır.
- **Hizmet:** ad, açıklama, **gerekli belgeler** (her satıra bir belge; vatandaş randevu almadan önce görür), işlem süresi,
  "Randevu ile hizmet verilir", "Etkin". Pasif hizmet uygulamada görünmez.
- **Randevu kuralları:** kişi başı açık randevu, günlük sınır, iptal için en geç süre, kaç gün ileriye randevu verileceği,
  gelmeme kısıtı. Boş bırakılan alan varsayılanı kullanır (varsayılanlar belediyeyle teyit bekliyor).
- **Haftalık çalışma planı:** her satır bir gün ve saat aralığıdır (ör. Pazartesi 09:00–12:00, 15 dakikalık aralık,
  kapasite 1). **"Planı kaydet"** daha önce alınmış randevuları değiştirmez.
- **"Saatleri aç":** kayıtlı plana göre önümüzdeki günlerin saatlerini hemen açar. (Sistem bunu düzenli olarak kendisi de yapar.)
- **Kapanış (tatil, izin, toplantı):** seçilen aralıktaki saatleri kapatır. **O saatlerdeki randevular iptal edilir ve
  vatandaşlara bildirim gider; geri alınamaz.** Süren kapanışlar listede görünür.
- Birim bilgilerini (ad, adres, telefon) yalnızca "Yönetici" değiştirir; adres ve telefonun **kaynağı** yazılmadan kaydedilmez.

---

## 7. Şikayet ve talepler

### 7.1 Gelen kutusu
Bildirimler **süresi (SLA) en yakın olan önce** sıralanır. Sekmeler: **"Gelen kutusu"**, **"Moderasyon kuyruğu"**,
**"Gizlenenler"** (son ikisi müdür ve üstü için). **"Süzgeç"** ile duruma, kategoriye, mahalleye, önceliğe, süresi
aşılanlara göre daraltın; metin aramasıyla takip no ya da başlık arayın.

Durumlar: "Alındı" → "İncelendi" → "Birime atandı" → "Çalışılıyor" → "Çözüldü" → "Kapandı"
(ayrıca "Reddedildi", "Yeniden açıldı").

### 7.2 Kayıt ekranı
Takip no'ya tıklayınca kayıt açılır: vatandaşın yazdığı, konum, fotoğraflar, iletişim bilgisi ve tüm geçmiş.
Kayıt açmak da denetim kaydına yazılır; yalnızca işiniz olan kayıtları açın.

- **"Vatandaşa yanıt yaz"**: vatandaş "Belediye" imzasıyla görür ve bildirim alır. Sık kullanılan yanıtlar için
  şablon seçip düzenleyebilirsiniz.
- **"İç not"**: yalnızca personel görür ("İç kayıt (vatandaş görmez)"). Vatandaşa söylenmeyecek bilgiyi **yalnızca
  buraya** yazın; yanıt kutusuna yazılan her şey vatandaşa gider.
- **Durum değiştirme**: her değişiklikte vatandaşa bildirim gider. "Çözüldü" derken mümkünse yapılan işi yanıtta
  kısaca anlatın ve çözüm fotoğrafı ekleyin.
- **"Atama"** / **"Bana ata"**: kaydın sorumlu personelini belirler.
- Müdür ve üstü: **"Öncelik"** ("Düşük", "Normal", "Yüksek", "Acil"), başka birime taşıma, **"Moderasyon"** (ön denetimde
  işaretlenen metni onayla ya da gizle), **"Yinelenen kaydı birleştir"** (bu kayıt kapanır, vatandaş açık kalan kayda
  yönlendirilir; **geri alınamaz**).

> Şikayet formu acil durumlar için değildir. Yangın, gaz kaçağı, yaralanma gibi bir bildirim görürseniz vatandaşı
> **112**'ye yönlendirin ve birim müdürünüze hemen haber verin.

### 7.3 Süre (SLA) ve yükseltme
Her kategorinin bir çözüm süresi vardır. Süre aşılınca kayıt listede "süresi aşıldı" olarak işaretlenir ve birim
müdürüne, ikinci eşikte üst yöneticiye otomatik bildirim gider. Kategori süreleri belediyeyle netleşecek (`TODO(VERİ)`).

### 7.4 Belediyenin sorumluluğunda olmayan konular
Elektrik, doğalgaz, su arızası gibi başka kurumların konuları için vatandaş uygulamada doğru kuruma yönlendirilir.
Böyle bir kayıt size gelirse yanıtta ilgili kurumun numarasını yazıp kaydı uygun durumla kapatın.

### 7.5 Vatandaş adına kayıt, raporlar, yanıt şablonları
- **"Vatandaş adına kayıt"**: telefonla arayan ya da gelen vatandaşın bildirimini siz girin. Vatandaşa **takip no**'yu
  söyleyin; cep numarası uygulama hesabıyla eşleşirse bildirimleri de alır.
- **"Raporlar"**: seçilen dönemdeki sayılar ve CSV indirme. Metin ve kişisel veri içermez; yönetime sunulabilir.
- **"Yanıt şablonları"** (müdür ve üstü): sık yazılan yanıtları bir kez yazın; personel kayıt ekranında seçip düzenler.

---

## 8. Kütüphane ("Kütüphane görevlisi", "Yönetici")

- **"Günün listesi"**: masa ve oda rezervasyonları. Gelen kişinin karekodunu **"Girişte doğrula"** kutusuna okutun.
  Giriş, başlangıçtan kısa süre önce ile başlangıçtan sonraki bekleme süresi içinde yapılabilir (varsayılan:
  5 dk önce – 15 dk sonra). **Bekleme süresinde giriş yapılmazsa masa kendiliğinden serbest kalır.**
- **"Salon ve masalar"**: masa/oda ekleyin, toplu masa ekleyin, pasife alın. Pasif masa yeni rezervasyona kapanır;
  alınmış rezervasyonlar kalır.
- **"Kurallar"**: açılış-kapanış saati, kişi başı günlük süre, tek seferde en uzun süre, gelmeme kısıtı, sınav dönemleri.
  Değişiklik yeni rezervasyonlara uygulanır. Sayılar belediyeyle teyit bekliyor.

---

## 9. İçerik ("İçerik editörü", "Yönetici")

Buradaki her bilgi **vatandaş uygulamasında doğrudan görünür.** Ortak kurallar:
- **Kaynak ve kontrol günü zorunludur.** Telefon, adres, saat gibi bilgileri nereden doğruladığınızı (ör. "Belediye
  sitesi duyurusu", "Muhtarlıkla telefonla teyit") ve hangi gün doğruladığınızı yazın. Emin olmadığınız bilgiyi girmeyin;
  boş kalması yanlış olmasından iyidir.
- **Bildirim gönderme geri alınamaz.** Bildirimli bir kayıt (duyuru, kesinti) kaydetmeden önce metni ve hedef
  mahalleyi bir kez daha okuyun.
- Silmek yerine çoğu zaman **gizlemek / haritadan kaldırmak** yeterlidir ve geri alınabilir.

| Ekran | Ne yapılır | Dikkat |
|---|---|---|
| "Nöbetçi eczaneler" | Resmî kaynaktan otomatik gelen nöbet listesini denetleyin; kaynakta hata ya da eksik varsa nöbeti **elle girin** | Kaynaktan gelen eczanenin adı/adresi burada değişmez; hata kaynağa bildirilmeli. Elle girilen nöbeti otomatik güncelleme ezmez |
| "Semt pazarları" | Pazar bilgisi, haftalık kural (gün + saat), **iptal / taşınma / saat değişikliği** istisnası | Takvim belediyenin yazılı duyurusundan girilir; bayram ve hava nedeniyle iptaller istisna olarak |
| "Duyurular" | Duyuru, kesinti, etkinlik, acil türünde; yayın başlangıç/bitiş (Türkiye saati), hedef mahalle, bildirim isteği | Bildirim geri alınamaz |
| "Acil numaralar" | Acil ve önemli numaralar, sıra | Her numara tek tek aranarak doğrulanmış olmalı |
| "Mahalle ve muhtarlar" | Mahalle, muhtar adı/telefonu/adresi | Muhtar değişince yeni kontrol günü yazın |
| "Manzara galerisi" | Ana sayfa fotoğrafları: yükleme, gizleme, sıra | **Fotoğrafçı ve lisans/izin zorunlu.** İnternetten rastgele fotoğraf kullanmayın. Konum bilgisi (EXIF) yüklemede silinir |
| "Etkinlikler" | Taslak → **"Yayınla"** → gerekirse **"İptal et"** (neden zorunlu) | Yayınlama geri alınamaz; yayındaki etkinlik silinmez, iptal edilir ve hatırlatma kuranlara bildirim gider |
| "Haritadaki yerler" | Hastane, sağlık ocağı, okul, park, toplanma alanı vb.: koordinat + kaynak | Eczane ve pazar yerleri kendi ekranlarından gelir |
| "Çöp toplama günleri" | Mahalle bazlı haftalık gün, tek günlük iptal/taşıma | Takvim Temizlik İşleri'nden yazılı alınacak (`TODO(VERİ)`) |
| "Kesinti bildirimleri" | Planlı / süren kesinti, **"Giderildi"**, mahalleye bildirim iste / gönderilmeden geri çek | Gönderilmiş bildirim geri alınamaz |
| "Anketler" | Taslak → **"Yayınla"** → **"Kapat"**, sonuçlar | Yayından sonra sorular değişmez; yalnız başlık, açıklama, bitiş ve sonuç görünürlüğü |

---

## 10. Sistem

### 10.1 Personel ve roller ("Yönetici", "Sistem yöneticisi")
- **Yeni hesap:** e-posta, ad soyad, rol ve (birime bağlı roller için) birim. Hesap açılınca ekranda **geçici parola bir
  kez gösterilir**; kişiye güvenli yoldan (yüz yüze ya da telefonla) iletin, e-postayla göndermeyin.
- **"Geçici parola ver"**: parolasını unutan kişi için; eski parola geçersiz olur ve tüm oturumları kapanır.
- **"İki adımlı doğrulamayı sıfırla"**: telefonunu kaybeden kişi için.
- **"Kilidi aç"**: hatalı denemeyle kilitlenen hesap için.
- İşten ayrılan ya da görev değiştiren personelin hesabını **aynı gün** pasife alın ya da rolünü değiştirin.
- "Yönetici" yönetici rolleri veremez; kimse kendi hesabının rolünü değiştiremez.

### 10.2 Denetim kayıtları ("Yönetici", "Sistem yöneticisi")
Panelde kim, ne zaman, neyi değiştirdi. Kayıtlar **silinemez ve değiştirilemez.** Kişiye, işleme ve tarihe göre süzün.
Bir personelin kayıtlarına "Personel ve roller" ekranındaki bağlantıdan da ulaşılır.

### 10.3 Hesabım (herkes)
E-posta ve rolünüz, **parola değiştirme**, kalan kurtarma kodu sayısı. Kurtarma kodunuz 3 ve altına düşünce uyarı
çıkar: doğrulama kodunuzu yazarak **yeni kodlar** alın (eskiler geçersiz olur). Parolanızı değiştirince açık olan tüm
panel oturumlarınız kapanır.

---

## 11. Bir şey ters giderse

| Ekranda gördüğünüz | Ne demek | Ne yapmalı |
|---|---|---|
| "Bu sayfa için yetkiniz yok" | Bu bölüm rolünüze açık değil | Gerekiyorsa birim müdürünüze ya da bilgi işleme başvurun |
| "Sayfa bulunamadı" / "Kayıt bulunamadı…" | Adres yanlış ya da kayıt silinmiş / kapsamınız dışında | Menüden ya da listeden yeniden açın |
| "Sayfa yüklenemedi" | Beklenmeyen hata | **"Tekrar dene"**; sürerse ekrandaki **destek numarasını** bilgi işleme iletin |
| "Sunucuya ulaşılamıyor…" | İnternet ya da sunucu bağlantısı yok | Bağlantınızı kontrol edip sayfayı yenileyin |
| "Bir şeyler ters gitti…" (kırmızı kutu) | O bilgi şu an okunamadı; sayfanın geri kalanı çalışır | Sayfayı yenileyin; sürerse bilgi işleme haber verin |
| "Oturumunuzun süresi doldu" | Uzun süre işlem yapılmadı | Yeniden giriş yapın; yarım kalan formu yeniden doldurmanız gerekebilir |
| Doğrulama kodu kabul edilmiyor | Telefonun saati kaymış ya da kod yenilenmiş | Bir sonraki kodu bekleyin; telefonun saatini "otomatik" yapın |
| "Birim listesi şu an alınamadı" | Birim bilgisi okunamadı | Sayfayı yenileyin; listeler boş görünse de veri silinmemiştir |

Bilgi işlem destek: `TODO(VERİ)` (telefon, e-posta, çalışma saatleri belediyeyle netleşecek).

---

## 12. Bu taslakta henüz olmayanlar

Aşağıdaki ekranlar hazırlandı ancak panele henüz eklenmedi (inceleme bekliyor); eklenince bu kılavuza bölüm olarak yazılacak:
kayıp/bulunan ilanları moderasyonu, kütüphane etkinlikleri ve kontenjanlı kayıt, bildirim merkezi (hedefli bildirim,
zamanlama, gönderim raporu), randevu/kütüphane kullanım ve memnuniyet raporları, pazar kuralı ve çöp gününü yerinde düzenleme.

**Belediyeyle netleşecekler:** randevu ve kütüphane kural sayıları, şikayet kategorileri ve çözüm süreleri, birimlerin
randevu verdiği hizmetler, pazar ve çöp takvimlerinin sorumlu müdürlüğü, destek iletişim bilgileri.
