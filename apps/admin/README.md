# KESTELİM Yönetim Paneli (Next.js)

Belediye personeli için randevu, şikayet ve içerik yönetimi (CLAUDE.md §8). Personel girişi hazır
(e-posta + parola + zorunlu TOTP, kurtarma kodları, geçici parolada zorunlu değişim; K-030, K-070); modül ekranları dilim dilim geliyor.

```bash
cp apps/admin/.env.example apps/admin/.env.local   # ADMIN_API_BASE_URL → çalışan API
npm run dev -w apps/admin        # http://localhost:3001
npm test -w apps/admin           # birim testleri (Node test runner): kontrast, oturum çerezleri, CSRF, hata metinleri
npm run typecheck -w apps/admin
npm run test:e2e -w apps/admin   # derler + Playwright (ortamda kurulu Chromium) ile sahte API'ye karşı (e2e/fake-api.ts, fake-content.ts, fake-faz4.ts, fake-lost-found.ts, fake-notifications.ts) tüm ekran akışları;
                                 # e2e/a11y.e2e.ts tüm ekranlarda erişilebilirlik + klavye odağı denetimi (K-148)
                                 # e2e/states.e2e.ts tüm ekranlarda boş / API hatası / bağlantı kopması / bulunamadı durumları (K-149)
                                 # e2e/role-matrix.e2e.ts altı rol × tüm ekranlar: menü, açılır/yetkisiz, yetkisiz ekranda API isteği yok
```

İlk yönetici hesabı API'de `npm run staff:create -w apps/api` ile açılır (K-030).

Belediye personeli için kullanım kılavuzu (taslak): [`docs/PANEL-KILAVUZU.md`](../../docs/PANEL-KILAVUZU.md). Ekran ya da düğme adı değişince kılavuz da güncellenir.

## Oturum (K-070)
Tarayıcı API'ye doğrudan gitmez; panelin kendi sunucu yolları (`src/app/bff/*`) API'yi çağırır. Jetonlar yalnızca
`httpOnly`, `SameSite=Strict` çerezlerde (HTTPS'te `__Host-` + `Secure`) durur; tarayıcı kodu jeton görmez.
`src/proxy.ts` her istekte: oturum kapısı (`/login?next=…`), CSRF (Origin + `x-csrf-token` = `kt_csrf` çerezi) ve
süresi dolan erişim jetonunun jeton başına **tek** yenilemesi. Tarayıcıdan sunucuya istekler `src/lib/bff-client.ts`'teki
`bff()` ile atılır (CSRF başlığını o ekler).

## İskelet (K-071)
- Menü `src/lib/nav/menu.ts`: her girdinin rolleri API'deki `@StaffAuth` listesiyle aynı; yeni ekran eklenince girdisi `ready: true` olur.
  `menu.contract.test.ts` bunu API kaynaklarını okuyarak denetler: yeni ekran eklenince çağırdığı uçlar `SCREEN_ENDPOINTS`'e yazılır;
  API'nin izin verdiği bir rolü bilerek gizlemek `NARROWER`'a gerekçesiyle girer.
- API çağrısı: sunucu bileşeninde `adminGet()` (`src/lib/server/me.ts`), tarayıcıda `bff('/bff/api/admin/...')`.
  `/bff/api` yalnızca `/api/v1/admin/*`'e (oturum uçları hariç) iletir.
- Ortak durumlar `src/components/shell/States.tsx`: `LoadingRows`, `EmptyState`, `Forbidden`, `StateMessage`, `PartialDataNotice`.
  Yardımcı liste (birim, hizmet, kategori, şablon) okunamazsa ekran boş liste ile çalışmaya devam eder ama `PartialDataNotice` ile söyler; okunamayan liste "hiç yok" gibi görünmez (K-149).

## Tasarım belirteçleri
Renkler mobil uygulamayla aynı paletten gelir (docs/TASARIM-SISTEMI.md, K-012) ve `src/app/globals.css` içinde
`--kt-*` CSS değişkenleri olarak tanımlıdır; açık ve koyu tema (`prefers-color-scheme`) ayrı ayrı yazılıdır.
Tailwind sınıfları bu belirteçlere bağlıdır: `bg-primary`, `text-on-surface`, `border-outline-variant`,
`bg-warning-container text-on-warning-container` gibi. Bileşenlerde ham renk (`#…`, `gray-300`) kullanılmaz.

- Her yazı/zemin çifti WCAG AA (4,5:1), kenarlık ve odak halkası 3:1 sağlar. `src/theme/contrast.test.ts`
  bu dosyayı okuyup iki temada da kontrol eder; yeni bir renk çifti kullanılınca teste de eklenir.
- Kurumsal renk izni gelirse yalnızca `globals.css` içindeki değerler değişir.

## Bileşenler (`src/components/ui/`)
| Bileşen | Ne için |
|---|---|
| `Button` | Ana / ikincil eylem; en az 48px yükseklik |
| `TextField` | Etiket + ipucu + hata metni, ekran okuyucu için `aria-describedby` bağlı |
| `Banner` | Bilgi / başarı / uyarı / hata kutusu: ikon + başlık + metin (yalnızca renk değil) |
| `Icon` | Küçük çizgi ikon seti; varsayılan olarak dekoratif (`aria-hidden`) |

Kullanıcıya görünen tüm metinler `src/messages/tr.ts` içindedir (CLAUDE.md §0.7).
`BrandMark` uygulamanın kendi işaretidir; belediye arması/logosu yazılı izin olmadan kullanılmaz (CLAUDE.md §12).

## Ekranlar
| Yol | Kim | Ne |
|---|---|---|
| `/login`, `/change-password` | herkes | Giriş + TOTP, zorunlu parola değişimi (K-070) |
| `/` | tüm personel | Ana sayfa: günün özeti (`/admin/dashboard/summary`, kendi birimleriniz ya da tümü; CONTENT_EDITOR için hızlı erişim) (K-079) |
| `/account` | tüm personel | Hesabım: parola, kurtarma kodları |
| `/staff`, `/staff/new`, `/staff/{id}` | ADMIN, SUPER_ADMIN | Personel, rol, birim; geçici parola, 2FA sıfırlama, kilit (K-072) |
| `/audit` | ADMIN, SUPER_ADMIN | Denetim kayıtları (süzgeç + sayfalama) |
| `/appointments`, `/appointments/phone` | STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN | Günlük liste, check-in, gelmedi, iptal, telefonla randevu (K-074) |
| `/appointments/manage`, `/appointments/manage/services/{id}` | UNIT_MANAGER, ADMIN, SUPER_ADMIN (birim ekleme/düzenleme: ADMIN, SUPER_ADMIN) | Hizmet + kurallar, haftalık plan, saatleri aç, kapanış + süren kapanışların listesi ve kaldırma (K-075, K-109, K-141) |
| `/complaints`, `/complaints/{id}` | STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN (moderasyon, öncelik, taşıma, birleştirme: müdür ve üstü) | Gelen kutusu + süzgeç, kayıt ekranı, durum/yanıt/iç not/atama (K-076) |
| `/complaints/new`, `/complaints/reports`, `/complaints/templates` | STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN (şablon yönetimi: müdür ve üstü) | Vatandaş adına kayıt, rapor + CSV, yanıt şablonları (K-077) |
| `/notifications`, `/notifications/{id}` | UNIT_MANAGER (kendi biriminin randevu sahipleri), CONTENT_EDITOR (ilçe/mahalle), ADMIN, SUPER_ADMIN (+ acil uyarı) | Bildirim merkezi: önce erişim hesabı, sonra gönder/zamanla; rapor, durdurma (K-036, K-145) |
| `/reports` | UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN | Randevu + kütüphane kullanımı (hafta/ay/aralık, birim), Excel/CSV; şikayet memnuniyeti (şikayet rolleri) (K-038, K-146) |
| `/reports/satisfaction` | UNIT_MANAGER, LIBRARY_STAFF, ADMIN, SUPER_ADMIN | Memnuniyet eğilimi: hafta/ay, şikayet + randevu + kütüphane puanı, birim ve kategori kırılımı, "az veri" uyarısı (K-115, K-160) |
| `/library`, `/library/resources`, `/library/rules` | LIBRARY_STAFF, ADMIN, SUPER_ADMIN | Günün listesi + giriş doğrulama, salon/masa, kurallar (K-078) |
| `/library/events`, `/library/events/{id}` | LIBRARY_STAFF, ADMIN, SUPER_ADMIN | Kontenjanlı etkinlik: ekle, düzenle (kontenjan tabanı), iptal + bildirim sayısı, katılımcılar, duruma göre kayıt sayıları + gelme oranı, 30 günden eski etkinlik bağlantısıyla açılır, bilet karekodu/koduyla giriş (K-037, K-117, K-144, K-162) |
| `/content/pharmacies` | CONTENT_EDITOR, ADMIN, SUPER_ADMIN | Nöbetçi eczane elle düzeltme (K-050, K-073) |
| `/content/markets` | CONTENT_EDITOR, ADMIN, SUPER_ADMIN | Semt pazarı: pazar bilgisi, haftalık kural ve iptal/taşınma/saat istisnası (ekle / yerinde düzenle / sil) (K-080, K-140, K-147) |
| `/content/announcements` | aynı | Duyuru: tür süzgeci, sayfalama, yayın aralığı (Türkiye saati), hedef mahalle, bildirim isteği (K-140) |
| `/content/contacts` | aynı | Acil ve önemli numaralar: kaynak + kontrol günü zorunlu (K-140) |
| `/content/neighborhoods` | aynı | Mahalle ve muhtar bilgisi; muhtar değişince yeni kontrol günü (K-140) |
| `/content/gallery` | aynı | Manzara galerisi: fotoğraf yükleme (EXIF'i API siler), fotoğrafçı + lisans zorunlu, gizle/sil (K-140) |
| `/content/events` | CONTENT_EDITOR, ADMIN, SUPER_ADMIN | Etkinlik: taslak → yayınla (geri alınmaz) → iptal + neden (bildirim); süzgeç + sayfalama (K-083, K-142) |
| `/content/poi` | aynı | Haritadaki yerler: koordinat + kaynak + kontrol günü zorunlu, haritadan kaldır, sil (K-084, K-142) |
| `/content/waste` | aynı | Çöp toplama: mahalle bazlı haftalık gün (ekle / düzenle / sil) + tek günlük iptal/taşıma (ekle / düzenle / sil) (K-085, K-142, K-147, K-161) |
| `/content/outages` | aynı | Kesinti: planlı/sürüyor/giderildi, mahalleye bildirim iste / gönderilmeden geri çek (K-086, K-142) |
| `/content/surveys` | aynı | Anket: taslak → yayınla → kapat, yayından sonra yalnız başlık/açıklama/bitiş/sonuç görünürlüğü; sonuçlar yazıyla (K-087, K-142) |
| `/content/lost-found` | aynı | Kayıp/bulunan ilanları: onay kuyruğu, vatandaş bildirimleri, onay / ret (neden ilan sahibine) / kaldır / bildirimleri kapat; tür/kategori/mahalle süzgeci; telefon maskeli (K-088, K-118, K-126, K-143, K-163) |

