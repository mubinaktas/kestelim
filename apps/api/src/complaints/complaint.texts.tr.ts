/** User-facing Turkish texts of the complaint module (clients may override with their own i18n). */
export const COMPLAINT_TEXTS_TR = {
  /** Shown above the form: the form is not for emergencies (CLAUDE.md §6.4, docs/KARARLAR.md K-024). */
  emergencyNotice:
    'Acil bir durum mu var? Yangın, gaz kaçağı, yaralanma gibi durumlarda bu formu kullanmayın, hemen 112’yi arayın.',
  /** Shown on a complaint whose text was held for review by the moderation pre-check. */
  moderationNotice:
    'Bildiriminiz kısa bir ön incelemeden sonra ilgili birime iletilecek. Lütfen kişisel bilgi ve kırıcı ifadeler kullanmayın.',
  /** Polite pre-send warnings (POST /complaints/precheck). */
  precheckProfanity:
    'Metninizde kırıcı olabilecek ifadeler var. Bildiriminiz daha hızlı işlensin diye bunları çıkarmanızı rica ederiz.',
  precheckPersonalData:
    'Metninizde telefon numarası, e-posta, IBAN ya da kimlik numarası gibi kişisel bilgi var. Güvenliğiniz için lütfen bunları silin; size kayıtlı numaranızdan ulaşılır.',
  /** Default explanation when a moderator hides a complaint. */
  hiddenByModeration:
    'Bildiriminiz kurallarımıza uymadığı için işleme alınamadı. Lütfen kişisel bilgi ve kırıcı ifade içermeyen yeni bir bildirim gönderin.',
  /** Shown on a complaint merged into another one. */
  merged: (trackingNo: string) =>
    `Bu bildirim aynı sorunla ilgili ${trackingNo} numaralı bildirimle birleştirildi. Çalışmalar o bildirim üzerinden yürütülüyor; desteğiniz oraya eklendi.`,
} as const;
