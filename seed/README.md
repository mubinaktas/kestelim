# seed/

Yalnızca **dev / staging** için örnek veri. Kurallar (CLAUDE.md §0.2):

- Buradaki her kayıt `[ÖRNEK]` etiketi taşır (ad/başlık alanında).
- Production veritabanına **asla** yüklenmez. Seed betiği `NODE_ENV=production` iken çalışmayı reddeder.
- Gerçek kişi adı, telefon veya adres kullanılmaz.

Faz 1'de eczane/pazar/duyuru örnek verisi buraya eklenecek.

## Demo verisi (Faz 5, K-107)

Belediyeye canlı gösterim için: `apps/api/src/demo/demo-seed.ts`.

```bash
# Ayrı bir demo veritabanı (adında "demo" geçmeli), NODE_ENV production olamaz
NODE_ENV=staging DATABASE_URL=postgresql://…/kestelim_demo npx prisma migrate deploy   # apps/api içinde
NODE_ENV=staging DATABASE_URL=postgresql://…/kestelim_demo npm run demo:seed -w apps/api
```

- Uydurulan her kayıt `[DEMO]` ile başlar; adresler "gerçek bir adres değildir" der. Tekrar çalıştırmak çoğaltmaz (sabit kimlikler).
- **Kişi yok:** vatandaş hesabı, telefon, muhtar adı eklenmez. Sunucu vatandaş olarak kendi telefonuyla girer (demo sunucusunda
  konsol SMS); personel hesabı `npm run staff:create -w apps/api` ile açılır.
- **Eczane yok:** uydurma bir "nöbetçi" eczane birini kapalı kapıya gönderebilir. Gösterimde panelden elle nöbet girilir.
- Gerçek veri olarak yalnızca doğrulanmış acil numaralar (112, BUSKİ 185, UEDAŞ 186; kaynak ve tarihiyle) eklenir.
