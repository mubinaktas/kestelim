/** All panel UI text (Turkish). No hard-coded strings in components (CLAUDE.md §0.7). */
export const tr = {
  appName: 'KESTELİM Yönetim Paneli',
  appDescription: 'Belediye personeli için randevu, şikayet ve içerik yönetimi',
  independentNotice:
    'KESTELİM bağımsız bir hemşehri uygulamasıdır; belediye ile sözleşme yapılana kadar resmî uygulama değildir.',
  login: {
    title: 'Personel girişi',
    email: 'E-posta',
    password: 'Parola',
    totp: 'Doğrulama uygulamasındaki 6 haneli kod',
    submit: 'Giriş yap',
    notReady: 'Personel girişi Faz 1’de etkinleşecek (e-posta + parola + zorunlu 2FA).',
  },
} as const;
