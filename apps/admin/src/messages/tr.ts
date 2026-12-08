/** All panel UI text (Turkish). No hard-coded strings in components (CLAUDE.md §0.7). */
export const tr = {
  appName: 'KESTELİM Yönetim Paneli',
  brandName: 'KESTELİM',
  brandSubtitle: 'Yönetim Paneli',
  appDescription: 'Belediye personeli için randevu, şikayet ve içerik yönetimi',
  independentNotice:
    'KESTELİM bağımsız bir hemşehri uygulamasıdır; belediye ile sözleşme yapılana kadar resmî uygulama değildir.',
  brandPanel: {
    headline: 'Vatandaş talepleri tek ekranda',
    lead: 'Kestel’de randevu, şikayet ve yerel duyuruları birim personeli için tek yerden yönetin.',
    featuresLabel: 'Paneldeki modüller',
    features: [
      { icon: 'calendar', title: 'Randevu yönetimi', text: 'Birim takvimleri, kapasite, QR ile doğrulama' },
      { icon: 'message', title: 'Şikayet ve talepler', text: 'Atama, süre (SLA) takibi, vatandaşa yanıt' },
      { icon: 'megaphone', title: 'İçerik', text: 'Duyuru, pazar takvimi, nöbetçi eczane düzeltmesi' },
      { icon: 'chart', title: 'Raporlar', text: 'Çözüm süresi, memnuniyet, mahalle dağılımı' },
    ],
    security: 'Zorunlu iki adımlı doğrulama · Her işlem denetim kaydına yazılır',
  },
  login: {
    title: 'Personel girişi',
    subtitle: 'Kurum e-postanız, parolanız ve doğrulama kodunuzla giriş yapın.',
    email: 'E-posta',
    emailPlaceholder: 'ad.soyad@ornek.bel.tr',
    password: 'Parola',
    totp: 'Doğrulama kodu',
    totpHint: 'Telefonunuzdaki doğrulama uygulamasında görünen 6 haneli kod.',
    submit: 'Giriş yap',
    notReadyTitle: 'Giriş henüz açık değil',
    notReady: 'Personel girişi Faz 1’de etkinleşecek (e-posta + parola + zorunlu 2FA).',
    help: 'Hesabınız yoksa ya da giriş yapamıyorsanız birim yöneticinize veya bilgi işlem birimine başvurun.',
  },
} as const;
