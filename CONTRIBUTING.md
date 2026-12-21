# Katkı Rehberi

KESTELİM açık kaynaklı bir hemşehri uygulamasıdır. Katkılarınızı bekleriz.

1. Önce bir issue açın ya da var olan birini seçin; büyük değişiklikler için tasarımı orada konuşalım.
2. Okuyun: [CLAUDE.md](CLAUDE.md) (proje kuralları), [docs/KARARLAR.md](docs/KARARLAR.md), [docs/TASARIM-SISTEMI.md](docs/TASARIM-SISTEMI.md).
3. Kurallar: kod ve commit **İngilizce** (Conventional Commits: `feat:`, `fix:`, `docs:`…), kullanıcıya görünen metin **Türkçe** ve string kaynaklarında.
4. **Uydurma veri yok:** eczane, pazar, telefon, adres gibi gerçek veriler kaynaklı olmalı; emin değilseniz `TODO(VERİ)` yazın.
5. Her özellik test içerir (randevu çakışması, OTP, yetki/IDOR, KVKK akışları için zorunlu).
6. Sır, anahtar, gerçek kişisel veri **asla** commit edilmez (`.env.example` kullanın).
7. Belediye amblemi veya başka marka görseli eklemeyin ([NOTICE.md](NOTICE.md)).
8. Küçük PR'lar açın; `main`'e doğrudan itmeyin.

Katkınızla kodun MIT lisansıyla yayımlanmasını kabul etmiş olursunuz.
