# KVKK Dokümanları

> Taslak klasörü. Hukuki metinler bir KVKK uzmanı/avukat tarafından gözden geçirilmeden yayınlanmaz.

Planlanan içerik (CLAUDE.md §10.1):

| Doküman | Durum |
|---|---|
| Aydınlatma metni (sürümlü, `kvkk_version`) | 🟡 Taslak 1.0: [aydinlatma-metni.md](aydinlatma-metni.md) — hukuki inceleme ve veri sorumlusu bilgisi bekliyor |
| Açık rıza metinleri (bildirim, konum, fotoğraf) | ⬜ Faz 1 |
| Gizlilik politikası (Play Store URL'si) | ⬜ Faz 1 |
| Saklama ve imha politikası | ⬜ Faz 1 |
| Veri akış şeması + işleme envanteri taslağı | ⬜ Faz 1 |
| Veri işleme sözleşmesi (DPA) taslağı — belediye veri sorumlusu, geliştirici veri işleyen | ⬜ Faz 5 |

## Şu an kodda uygulanan teknik kontroller
- Toplanan kimlik verisi: yalnızca telefon numarası (TC kimlik no **toplanmıyor**).
- OTP kodları düz metin saklanmıyor (HMAC-SHA256 + gizli pepper).
- Yenileme jetonları yalnızca SHA-256 özetiyle saklanıyor.
- Loglarda telefon numarası maskeleniyor (son 2 hane hariç).
- `audit_logs` tablosu veritabanı tetikleyicisiyle değiştirilemez/silinemez.
- Android: `allowBackup=false`, jetonlar Keystore ile şifreli, yalnızca HTTPS (debug hariç).
- iOS: jetonlar Keychain'de (`ThisDeviceOnly`: iCloud'a ve başka cihaza geçmez), ATS açık (yalnızca yerel geliştirme istisnası).
