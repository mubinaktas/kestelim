# Tasarım Sistemi

> CLAUDE.md §7 ve §9. Kod: `apps/mobile/composeApp/src/commonMain/kotlin/app/kestelim/ui/` (`theme/`, `components/`).
> Android ve iOS aynı Compose kodunu kullanır (K-021). Panel (Next.js) aynı renk belirteçlerini CSS değişkenleri olarak kullanır (`apps/admin/src/app/globals.css`, bkz. `apps/admin/README.md`).
> Kurumsal renk/logo izni gelirse yalnızca `theme/Color.kt` değişir (K-012).

## 1. İlkeler
1. **Okunabilirlik önce gelir.** Her metin/zemin çifti WCAG AA'yı (4,5:1) geçer. Bu bir testle korunur:
   `ThemeContrastTest` (açık + koyu tema, durum renkleri, ana sayfa görseli üstündeki yazı). Yeni bir renk çifti eklenince teste de eklenir.
2. **Durum yalnızca renkle anlatılmaz.** Her durumda renk + ikon + metin birlikte olur (renk körlüğü).
3. **Büyük dokunma alanı.** En az 48dp (iOS 44pt). Ana eylem düğmeleri 56dp.
4. **Yazı sistem ayarına uyar.** Tüm yazı boyutları `sp`. Sabit yükseklikli metin kutusu yok, uzun etiketler satır kırar.
5. **Çıkmaz sokak yok.** Hata ekranında her zaman "Tekrar dene", uygun yerde "Telefonla ulaşın".
6. **Dürüst boş durum.** Veri bağlanmadıysa "henüz bağlanmadı" yazar, örnek veri gösterilmez (CLAUDE.md §0.2).
7. **Resmî görünüm yok.** "Bağımsız hemşehri uygulaması" notu görünür (CLAUDE.md §12). Kestel amblemi yalnızca demo/pilot için, tek `KestelLogo` bileşeniyle kullanılır; belediye izni olmadan yayına çıkmaz (K-065).

## 2. Renk
Doğa paleti (K-012). Dinamik (duvar kâğıdı) renk kapalı: kimlik ve kontrast her cihazda aynı kalsın.

| Rol | Açık | Koyu | Kullanım |
|---|---|---|---|
| primary | `#2E6B3F` orman yeşili | `#99D4A1` | Ana düğme, seçili sekme |
| secondary | `#9A4F1C` toprak | `#FFB68D` | Hızlı eylem kutuları (container tonu) |
| tertiary | `#2F6A8F` gökyüzü | `#9ACCF5` | Bilgi vurgusu |
| error | `#BA1A1A` | `#FFB4AB` | Hata, 112 |
| surface / background | `#F8FAF5` | `#111411` | Zemin |
| surfaceContainer* | `#FFFFFF` → `#E1E3DE` | `#0C0F0C` → `#323531` | Kart, alt çubuk, sayfa. Material'ın varsayılan mor tonları sızmasın diye **hepsi tanımlı** |

**Durum tonları** (`StatusColors`, `KestelimTheme.statusColors`):

| Ton | İkon | Açık (zemin / yazı) | Koyu (zemin / yazı) | Örnek |
|---|---|---|---|---|
| INFO | ⓘ Info | `#C9E6FF` / `#001E2F` | `#0B4D6F` / `#C9E6FF` | "Pazar bugün 08:00–18:00" |
| SUCCESS | ✓ CheckCircle | `#D3F0D8` / `#0B3D1A` | `#1E4D2B` / `#C1EFC9` | "Çözüldü", "Randevunuz alındı" |
| WARNING | ⚠ Warning | `#FFE08A` / `#3D2E00` | `#4D3A00` / `#FFE08A` | "Bu bilgi güncel olmayabilir" (eczane, 24 saat) |
| ERROR | ✕ Close | `#FFDAD6` / `#410002` | `#93000A` / `#FFDAD6` | "Dolu", "İptal edildi", 112 kutusu |
| NEUTRAL | — | `#DCE5DA` / `#414941` | `#414941` / `#C0C9BE` | "Alındı", "Beklemede" |

**Ana sayfa görseli (hero):** iki temada da koyu gökyüzü → orman yeşili geçişi, üstünde beyaz yazı (≥ 5,8:1).
Gerçek fotoğraflar gelince fotoğrafın altına koyu bir geçiş (scrim) konur, yazı yine beyaz kalır.

> 2026-12-07 düzeltmesi: Önceki sürümde koyu temada hero arka planı açık maviydi ve beyaz yazının kontrastı 1,7:1'di.
> Kartlar ve alt çubuk da Material'ın varsayılan mor yüzey tonlarını alıyordu. İkisi de giderildi.

## 3. Yazı
Material 3 ölçeği. Gövde metni biraz büyütüldü (`bodyLarge` 17sp, `bodyMedium` 15sp, `labelLarge` 15sp).
Başlıklar `SemiBold`. Font: sistem fontu (Android Roboto, iOS San Francisco). Ek font yükü yok, Türkçe karakterler tam.
`%200` yazı boyutunda (Android) ve en büyük Dynamic Type'ta (iOS) ekranlar kaydırılabilir kalmalı. Faz 4 kabul testi.

## 4. Boşluk, boyut, şekil
- **Boşluk** (`Spacing`): 4 · 8 · 12 · 16 · 24 · 32 dp. Ekran kenarı 16dp, bölümler arası 16–24dp.
- **Boyut** (`Sizes`): dokunma alanı 48dp, ana düğme 56dp, ikon 24dp, hızlı eylem ikonu 32dp.
- **Şekil:** küçük 10dp, orta 16dp, büyük 24dp köşe. Sıcak, yuvarlak hatlar (CLAUDE.md §7).

## 5. Bileşenler (`ui/components/`)

| Bileşen | Ne için | Erişilebilirlik notu |
|---|---|---|
| `PrimaryButton` / `SecondaryButton` | Ekranın ana / ikincil eylemi | 56dp, ikon dekoratif, etiket satır kırar; `PrimaryButton(loading = true)` çift gönderimi engeller, halka "Yükleniyor" okunur |
| `StatusBadge` | Randevu/şikayet durumu, "Dolu" | İkon + metin, tek öğe olarak okunur |
| `InfoBanner` | Eski veri uyarısı, pazar iptali, kesinti | Başlık + açıklama birlikte okunur, isteğe bağlı eylem düğmesi |
| `EmergencyCallout` | "Acil durumda 112" kutusu (şikayet formu, hizmetler) | Başlık işaretli; düğme arama ekranını 112 yazılı açar (aramayı kullanıcı başlatır) |
| `ErrorState` | Hata ekranı | "Tekrar dene" + isteğe bağlı "Telefonla ulaşın"; `fullScreen = true` kaydırılır (%200 yazıda kesilmez), başka listenin içindeyse kapalı kalır |
| `OfflineSavedBanner` | Telefondaki kayıtlı kopya gösterilirken "İnternet bağlantısı yok" | Tüm liste ekranlarında aynı metin ve ikon |
| `SectionHeader` | Bölüm başlığı | `heading()`: ekran okuyucuda başlıklar arası atlama |
| `ComingSoonScreen` | Henüz gelmeyen sekmeler | Üstüne gerçek içerik (ör. 112 kutusu) eklenebilir |

Kurallar:
- Ekranlarda ham `dp` ve renk yerine `Spacing`, `Sizes`, `MaterialTheme.colorScheme` ve `KestelimTheme.statusColors` kullanılır.
- Sekme ve ekran kenar boşluğu `Spacing.l` (16dp); kartlar arası `Spacing.m`.
- Seçili/durum bilgisi yalnızca renkle verilmez: ikon (ör. seçili çip tiki) veya yazı (ör. "Seçilen puan: 3 / 5") eşlik eder.
- Büyük yazıda (>%130) hızlı eylem ızgarası 3 yerine 2 sütun olur.
- Kullanıcıya görünen her metin `composeResources/values/strings.xml`'de (CLAUDE.md §0.7).
- Dekoratif ikonlarda `contentDescription = null`; tek başına anlam taşıyan ikonda (ör. yalnız ikonlu düğme) Türkçe açıklama zorunlu.

## 6. Ekran prototipleri
Faz 0 için 8 ana ekranın tıklanabilir HTML prototipi hazırlandı (bu belgeyle aynı renk ve bileşenler; tüm veriler `[ÖRNEK]` etiketli):
Ana sayfa · Nöbetçi eczane (eski veri uyarısıyla) · Pazar takvimi · Randevu akışı (birim → hizmet → gün/saat → onay) ·
Randevu kartı (QR) · Şikayet formu (112 uyarısıyla) · Şikayet takibi (durum zaman çizelgesi) · Yaşlı modu ana sayfası.
Prototip tasarım konuşması içindir; davranışın kaynağı Compose kodudur. Ekranlar uygulandıkça prototipten değil bu belgeden ve koddan ilerlenir.

## 7. Henüz yapılmadı
- Gerçek fotoğraflı hero galerisi (lisanslı fotoğraf yok, VERI-KAYNAKLARI §6), splash ve 3 ekranlık tanıtım.
- Yüklenme iskeleti (skeleton), boş durum çizimleri.
- Uygulama içi "Büyük yazı" ve "Yaşlı modu" ayarları (Faz 4).
- TalkBack/VoiceOver ile gerçek cihaz testi (iOS için Mac gerekir, K-022).
