# KESTELİM Yönetim Paneli (Next.js)

Belediye personeli için randevu, şikayet ve içerik yönetimi (CLAUDE.md §8). Şu an giriş (e-posta + parola + zorunlu TOTP 2FA,
ilk girişte kurulum + kurtarma kodları) ve karşılama sayfası (`/panel`) var; diğer panel ekranları Faz 1'de gelir.
API adresi `NEXT_PUBLIC_API_URL` (varsayılan `http://localhost:3000`). Jetonlar şimdilik `sessionStorage`'da;
üretimden önce httpOnly çerezlere taşınacak (`TODO(GÜVENLİK)`).

```bash
npm run dev -w apps/admin        # http://localhost:3001
npm test -w apps/admin           # renk kontrastı testi (Node test runner)
npm run typecheck -w apps/admin
```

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
