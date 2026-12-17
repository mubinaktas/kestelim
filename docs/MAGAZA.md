# Mağaza hazırlığı — Google Play ve App Store (taslak)

> CLAUDE.md §12, K-098. Bu belge **taslaktır**: yayın hesabı, gizlilik politikası adresi ve belediye ile konumlandırma
> netleşmeden mağazaya gönderilmez. `TODO(VERİ)` işaretli her satır dış teyit bekliyor.

## 1. Sürüm
- Tek kaynak: `apps/mobile/version.properties` (`versionName` = kullanıcıya görünen, `versionCode` = her yüklemede +1, asla tekrar
  kullanılmaz). iOS aynı değerleri `iosApp/project.yml` içinde taşır (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`);
  `./gradlew verifyAppVersion` ikisinin eşit olduğunu denetler.
- Şimdiki sürüm: **0.1.0 (1)**. İlk kapalı test bu numarayla yüklenebilir.
- Uygulama kimliği `app.kestelim` hâlâ geçici (K-011, `TODO(KARAR)`): yayın hesabı kimin adına açılacaksa (bağımsız geliştirici /
  belediye) ona göre ilk yüklemeden **önce** kesinleşmeli; Play'de sonradan değiştirilemez.

## 2. Derleme
| Çıktı | Komut (`apps/mobile`) | Durum |
|---|---|---|
| Android imzasız APK (R8) | `./gradlew :androidApp:assembleRelease` | ✅ yerelde derlendi (`androidApp-release-unsigned.apk`) |
| Android App Bundle (Play) | `./gradlew :androidApp:bundleRelease` | ✅ yerelde derlendi (`androidApp-release.aab`, imzasız) |
| iOS arşiv (TestFlight) | Xcode / macOS CI | ⬜ Mac ve Apple Developer hesabı gerekli (K-022) |

**İmzalama bu depoda yapılmaz.** Ajanların imza anahtarı oluşturması, okuması ya da derlemeye bağlaması proje kuralıyla yasak
(CLAUDE.md §0.10). Önerilen yol (kullanıcının kararı): Play App Signing açık; **yükleme anahtarını** kullanıcı kendi oluşturur ve
saklar (yedeği §14 "imzalama anahtarı yedeği"), AAB'yi kendi imzalar ya da CI'a gizli değişken olarak verir. İmzalama ayarının
derleme dosyasına nasıl ekleneceği kullanıcı onaylı ayrı bir PR'ın işidir. iOS'ta imzalama Xcode "Automatically manage signing" ile
Apple Developer ekibinden gelir.

## 3. Mağaza metinleri (Türkçe, taslak)
**Uygulama adı (≤30):** KESTELİM – Kestel Hemşehri
**Kısa açıklama (Play, ≤80):** Nöbetçi eczane, semt pazarı, randevu ve şikayet takibi tek uygulamada.
**App Store alt başlık (≤30):** Kestel için yerel hizmetler

**Uzun açıklama:**
> KESTELİM, Bursa Kestel'de yaşayanlar için hazırlanmış bağımsız bir hemşehri uygulamasıdır.
>
> • Nöbetçi eczaneler: bugün nöbette olan eczaneler, nöbet saatleri, tek dokunuşla arama ve yol tarifi. İnternet yokken son bilgi
>   gösterilir; bilgi eskiyse açıkça uyarılır.
> • Semt pazarı: bugün ve bu hafta hangi mahallede pazar kurulduğu, iptal ve taşınma uyarıları.
> • Randevu: birim ve hizmet seçip gün ve saat alın; randevu kodu ve QR ile gidin, gerekirse iptal edin.
> • Şikayet, talep, öneri: fotoğraf ve konumla bildirin, takip numarasıyla durumunu izleyin, çözüm sonrası puan verin.
> • Duyurular, etkinlikler, acil ve önemli numaralar, muhtarlık rehberi.
> • Ana ekran widget'ı: bugünkü nöbetçi eczane ve pazar bir bakışta.
>
> Büyük yazı ve ekran okuyucu (TalkBack / VoiceOver) desteklenir. Eczane, pazar, duyuru ve rehber bilgileri giriş yapmadan da
> görülebilir; randevu ve şikayet için telefon numaranızla giriş yaparsınız.
>
> KESTELİM bağımsız bir uygulamadır; Kestel Belediyesi'nin resmî uygulaması değildir. Acil durumda 112'yi arayın.

- Son cümle ve "bağımsız" ifadesi belediye ile sözleşme yapılana kadar **zorunlu** (CLAUDE.md §7, §12). Belediye logosu/arması
  ekran görüntülerinde ve simgede kullanılmaz.
- Anahtar sözcükler (App Store, ≤100 karakter): `Kestel,Bursa,nöbetçi eczane,semt pazarı,belediye,randevu,şikayet,muhtar,duyuru`
- Kategori: `TODO(KARAR)`. Aday: Play → *Haritalar ve Navigasyon* ya da *Ev ve Ev Yaşamı*; App Store → *Utilities* (birincil),
  *Navigation* (ikincil). Yayıncı belediye olursa Play'in kamu kurumu uygulamaları politikası ayrıca okunur (CLAUDE.md §12).
- İçerik derecelendirmesi: şiddet/cinsellik yok; kullanıcıların yazdığı içerik var (şikayet metni) ama başkalarına açık değil →
  IARC anketinde "kullanıcılar arası etkileşim yok". Yaş: 3+ / 4+.

### Ekran görüntüsü listesi (gerçek veriyle, `[ÖRNEK]` veri **kullanılmaz**)
1. Ana sayfa (Bugün kartı) · 2. Nöbetçi eczane listesi · 3. Semt pazarı haftalık takvim · 4. Randevu: saat seçimi ·
5. Randevu kodu + QR · 6. Şikayet formu · 7. Şikayet zaman çizelgesi · 8. Büyük yazı modu.
`TODO(VERİ)`: gerçek eczane/pazar verisi ve kişisel veri içermeyen demo hesabı (Faz 5 demo ortamı) hazır olunca çekilir.

## 4. Google Play "Veri güvenliği" formu (taslak, koddaki duruma göre)
| Veri türü (Play) | Toplanıyor mu | Neden | Zorunlu mu | Not |
|---|---|---|---|---|
| Telefon numarası | Evet | Hesap (SMS ile giriş) | Evet (giriş için) | Misafir kullanım girişsiz |
| Ad | Evet | Hesap, şikayet/randevu sahibi | Hayır | Profilde |
| Mahalle (kaba konum sayılmaz, kullanıcı seçer) | Evet | Kişiselleştirme | Hayır | |
| Kesin konum | Evet | Şikayet yeri | Hayır | Yalnızca kullanıcı haritada işaretler / GPS'e izin verirse, o anda; arka planda yok |
| Fotoğraflar | Evet | Şikayet eki | Hayır | Cihazda küçültülür, EXIF/GPS silinir (K-068) |
| Diğer kullanıcı içeriği | Evet | Şikayet metni, puan yorumu | Hayır | |
| Cihaz kimliği | Evet | Bildirim (FCM jetonu), kurulum kimliği | Hayır | Bildirim izni verilirse |
| Uygulama etkileşimi / analitik | Hayır | | | Analitik SDK yok |
| Kilitlenme günlükleri | `TODO` | | | Crashlytics henüz eklenmedi; eklenince "Evet, uygulama işlevselliği" |

- Üçüncü taraflarla **paylaşım**: yok. SMS sağlayıcı (numara) ve Firebase (bildirim jetonu) **hizmet sağlayıcı** olarak işler;
  Play tanımına göre "paylaşım" sayılmaz. `TODO(VERİ)`: seçilen SMS sağlayıcı adı aydınlatma metnine.
- Aktarım sırasında şifreleme: **Evet** (yalnızca HTTPS, K-094).
- Silme: **Evet**, uygulama içinden "Hesabımı sil" + `TODO(VERİ)` web'den silme talebi sayfası adresi (Play zorunlu kılıyor).
- Gizlilik politikası adresi: `TODO(VERİ)` (docs/KVKK metinlerinin yayımlandığı adres; hukuki inceleme bekliyor).

## 5. App Store "App Privacy" (taslak)
- **Data Linked to You:** Contact Info (Phone Number, Name), Location (Precise — yalnızca şikayet), User Content (Photos, Other),
  Identifiers (Device ID — bildirim jetonu).
- **Data Used to Track You:** yok. Reklam yok, App Tracking Transparency istemi gerekmez.
- Hesap silme uygulama içinde (Guideline 5.1.1(v)) ✅.
- Export compliance: yalnızca standart HTTPS → `ITSAppUsesNonExemptEncryption = NO` (Info.plist'e mağaza hazırlığında eklenir).

## 6. Yayın sırası
Play: dahili test → kapalı test (en az 50 gerçek kullanıcı, farklı yaşlar; Faz 5 kabulü) → üretim kademeli %5 → %20 → %100.
iOS: TestFlight dahili → harici → App Review → aşamalı yayın. Ayrıntılı kontrol listesi: `docs/RELEASE_CHECKLIST.md`.

## 7. Açık (kullanıcı / belediye)
- Yayın hesabı: kişisel mi, kurumsal mı, belediyenin mi (Play geliştirici hesabı türü, Apple Developer Program + D-U-N-S).
- Uygulama kimliği / bundle id (K-011), gizlilik politikası ve hesap silme web adresleri, SMS sağlayıcı adı.
- Yükleme anahtarı ve Play App Signing kararı (ajan yapamaz, §2).
