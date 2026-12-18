# KVKK Dokümanları

> Taslak klasörü. Hukuki metinler bir KVKK uzmanı/avukat tarafından gözden geçirilmeden yayınlanmaz.

Planlanan içerik (CLAUDE.md §10.1):

| Doküman | Durum |
|---|---|
| Aydınlatma metni (sürümlü, `kvkk_version`) | 🟡 Uygulamadaki kısa metin 1.0: [aydinlatma-metni.md](aydinlatma-metni.md). Tüm modülleri kapsayan **kapsamlı taslak 2.0**: [aydinlatma-metni-tam.md](aydinlatma-metni-tam.md) — hukuki inceleme ve veri sorumlusu bilgisi bekliyor |
| Açık rıza metinleri (bildirim, konum, fotoğraf, galeri izni) | 🟡 Kapsamlı taslağın §4'ünde; ayrı metinler hukuki incelemeden sonra |
| Gizlilik politikası (mağaza URL'si) | ⬜ Kapsamlı aydınlatma metninden türetilecek (docs/MAGAZA.md) |
| Saklama ve imha politikası | 🟡 Taslak 0.1: [saklama-ve-imha-politikasi.md](saklama-ve-imha-politikasi.md) — koddaki gerçek süreler; yasal süreler `TODO(VERİ)` |
| Veri akış şeması + işleme envanteri taslağı | 🟡 Taslak 0.1: [isleme-envanteri.md](isleme-envanteri.md) |
| Kişisel veri ihlali müdahalesi (72 saat) | 🟡 docs/RUNBOOK.md "Kişisel veri ihlali" |
| Veri işleme sözleşmesi (DPA) taslağı — belediye veri sorumlusu, geliştirici veri işleyen | ⬜ Faz 5 (satış paketiyle) |

## Şu an kodda uygulanan teknik kontroller
- Toplanan kimlik verisi: yalnızca telefon numarası (TC kimlik no **toplanmıyor**).
- OTP kodları düz metin saklanmıyor (HMAC-SHA256 + gizli pepper).
- Yenileme jetonları yalnızca SHA-256 özetiyle saklanıyor.
- Loglarda telefon numarası maskeleniyor (son 2 hane hariç).
- `audit_logs` tablosu veritabanı tetikleyicisiyle değiştirilemez/silinemez.
- Android: `allowBackup=false`, jetonlar Keystore ile şifreli, yalnızca HTTPS (debug hariç).
- iOS: jetonlar Keychain'de (`ThisDeviceOnly`: iCloud'a ve başka cihaza geçmez), ATS açık (yalnızca yerel geliştirme istisnası).
