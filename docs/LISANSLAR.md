# Üçüncü taraf lisansları (CLAUDE.md §12)

GPL/LGPL/AGPL bağımlılık kullanılmaz (kapalı kaynak dağıtım ve belediyeye devirle uyumsuz olabilir).
Yeni bağımlılık eklerken bu tabloya ekleyin.

## Mobil (apps/mobile, `gradle/libs.versions.toml`)
| Kütüphane | Lisans | Not |
|---|---|---|
| Kotlin stdlib, kotlinx-coroutines, kotlinx-serialization, kotlinx-datetime | Apache-2.0 | JetBrains |
| Compose Multiplatform (runtime, foundation, ui, material3, resources, icons) | Apache-2.0 | JetBrains / AOSP |
| JetBrains Lifecycle, Navigation (KMP) | Apache-2.0 | |
| Ktor client (core, OkHttp, Darwin, content-negotiation, serialization) | Apache-2.0 | |
| AndroidX activity-compose, core-ktx | Apache-2.0 | |
| desugar_jdk_libs | GPL-2.0 **with Classpath Exception** | Android derleme aracı; sınıf yolu istisnası sayesinde uygulama koduna bulaşmaz (Google'ın resmi önerisi) |
| multiplatform-settings (russhwolf) | Apache-2.0 | yalnızca iOS |
| qrose (alexzhirkevich) | MIT | randevu karekodu |
| Coil 3 (coil-compose, coil-network-ktor3) + Okio | Apache-2.0 | manzara galerisi ve kayıp/bulunan fotoğrafları, K-137 |
| AndroidX Glance (glance-appwidget) | Apache-2.0 | ana ekran widget'ı, K-096 |
| Firebase Cloud Messaging (firebase-messaging, Android) | Apache-2.0 (SDK; hizmet Google Firebase şartlarına tabi) | anlık bildirim jetonu, K-091 |
| AndroidX Browser (Custom Tabs) | Apache-2.0 | belediye sayfaları uygulama içinde açılır, K-191 |
| PT Sans (yazı tipi) | SIL OFL 1.1, ayrılmış adlı | değiştirilmeden; metin: `apps/mobile/docs/lisanslar/PT-Sans-OFL.txt`, K-189 |
| Material Icons (`WebIcons.kt`) | Apache-2.0 | Google; yalnız kullanılan simgelerin çizim yolları, K-189 |
| Tabler Icons (`Art.kt`) | MIT | Paweł Kuna; yalnız kullanılan simgelerin çizim yolları; metin: `apps/mobile/docs/lisanslar/Tabler-Icons-MIT.txt`, K-245 |

## API (`apps/api`) — seçilerek eklenenler
| Kütüphane | Lisans | Not |
|---|---|---|
| jpeg-js | BSD-3-Clause | şikayet fotoğrafı küçük resmi (K-081) |
| pngjs | MIT | şikayet fotoğrafı küçük resmi (K-081) |
| ClamAV (clamd) | GPL-2.0 | **bağımlılık değil**: ayrı süreç/konteyner, TCP üzerinden konuşulur; API koduna bağlanmaz. `sharp`/libvips (LGPL-3.0) bu yüzden **seçilmedi** |

API (`apps/api`) ve panel (`apps/admin`) için tablo: `TODO` — `npx license-checker --production --summary` ile üretilecek.
