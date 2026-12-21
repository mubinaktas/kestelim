# Üçüncü taraf lisansları (CLAUDE.md §12)

GPL/LGPL/AGPL bağımlılık kullanılmaz (proje MIT ile açık kaynaktır, K-070; GPL ailesi MIT ile uyumsuz olabilir).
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

API (`apps/api`) ve panel (`apps/admin`) için tablo: `TODO` — `npx license-checker --production --summary` ile üretilecek.
