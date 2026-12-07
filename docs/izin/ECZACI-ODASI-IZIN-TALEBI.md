# Bursa Eczacı Odası — Nöbetçi eczane verisi kullanım izni talebi (TASLAK)

> **Durum:** Taslak, gönderilmedi. Gönderen, tarih ve iletişim alanları köşeli parantezle bırakıldı; uydurma bilgi yok.
> Bağlam: docs/VERI-KAYNAKLARI.md §1.1, docs/KARARLAR.md K-018.

## Gönderim notları
- **Kim göndermeli:** Tercihen Kestel Belediyesi (veri sorumlusu ve hizmetin sahibi olarak). Belediye ile anlaşma
  yoksa geliştirici kendi adına gönderir; bu durumda uygulama "bağımsız hemşehri uygulaması / pilot" olarak tanıtılır,
  belediyenin resmî uygulaması olduğu söylenmez (CLAUDE.md §12).
- **Nereye:** Oda'nın sitesindeki adres: eczaciodasi@beo.org.tr. Belediye gönderecekse resmî yazı/KEP yolu tercih edilir.
- **Ekler:** Nöbetçi eczane ekranının görüntüsü (eski veri uyarısı ve "Kaynak: Bursa Eczacı Odası" satırı görünür şekilde),
  bir sayfalık uygulama özeti.
- **Yanıt gelince:** Tarih, yanıtlayan birim, izin kapsamı ve koşullar VERI-KAYNAKLARI.md §1.1'e yazılır; K-018 güncellenir.
  İzin gelmeden scraper yalnızca dev/staging'de çalışır.

---

**Bursa Eczacı Odası Başkanlığı'na**

Konu: Nöbetçi eczane bilgisinin KESTELİM mobil uygulamasında gösterilmesi hakkında izin ve veri paylaşımı talebi

[TARİH]

Sayın Başkan,

Kestel ilçesinde yaşayan vatandaşların belediye hizmetlerine ve yerel bilgilere tek yerden ulaşabilmesi için
KESTELİM adlı bir mobil uygulama geliştirilmektedir. Uygulamanın en çok kullanılacağını düşündüğümüz bölümlerinden
biri, Kestel'deki güncel nöbetçi eczanelerin gösterildiği ekrandır.

Nöbetçi eczane bilgisinin doğru ve güncel olması vatandaş sağlığı açısından önemlidir. Bu nedenle bilgiyi gazete veya
toplayıcı sitelerden değil, yalnızca Odanızın resmî yayınından almak istiyoruz. Bu konuda iznini ve desteğinizi rica ederiz.

**Talebimiz (öncelik sırasıyla):**

1. **Makine tarafından okunabilir veri:** Odanızın uygun görmesi halinde Kestel (veya Bursa geneli) nöbet listesinin
   JSON, CSV ya da benzeri bir biçimde paylaşılması. Mümkünse bugünün yanında ertesi günün veya haftanın listesi de.
2. **Bu mümkün değilse:** https://www.beo.org.tr/nobetci-eczaneler sayfasındaki herkese açık listenin, aşağıdaki
   koşullarla otomatik olarak okunmasına yazılı izin verilmesi.

**Uyacağımız koşullar:**

- Sayfa günde en fazla 4 kez okunur; sunucunuza yük bindirmeyecek şekilde, uygulamayı tanımlayan bir kimlikle (User-Agent).
- Yalnızca nöbet bilgisi (eczane adı, adres, telefon, nöbet başlangıç ve bitiş saati) kullanılır. Bilgi değiştirilmez
  ve başka amaçla kullanılmaz.
- Uygulamada her zaman **"Kaynak: Bursa Eczacı Odası"** ve son güncelleme saati gösterilir. Odanızın sayfasına bağlantı verilir.
- Bilgi 24 saatten eskiyse kullanıcıya açık bir uyarı gösterilir ve eczaneyi aramadan önce doğrulaması önerilir.
- Odanızın bildireceği bir düzeltme en kısa sürede uygulamaya yansıtılır. Bunun için bir iletişim kişisi belirtiriz.
- Odanızın talebi halinde otomatik okuma derhal durdurulur.

Uygulamanın nöbetçi eczane ekranını ve kısa bir tanıtımını ekte sunuyoruz. Sorularınız için aşağıdaki iletişim
bilgilerinden bize ulaşabilirsiniz.

Gereğini bilgilerinize arz ederiz.

[GÖNDEREN ADI / KURUM]
[UNVAN]
[TELEFON] · [E-POSTA]
[İMZA]

Ekler:
1. Nöbetçi eczane ekranı görüntüsü
2. KESTELİM kısa tanıtım (1 sayfa)
