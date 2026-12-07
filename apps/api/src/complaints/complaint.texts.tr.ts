/** User-facing Turkish texts of the complaint module (clients may override with their own i18n). */
export const COMPLAINT_TEXTS_TR = {
  /** Shown above the form: the form is not for emergencies (CLAUDE.md §6.4, docs/KARARLAR.md K-024). */
  emergencyNotice:
    'Acil bir durum mu var? Yangın, gaz kaçağı, yaralanma gibi durumlarda bu formu kullanmayın, hemen 112’yi arayın.',
  /** Shown on a complaint whose text was held for review by the moderation pre-check. */
  moderationNotice:
    'Bildiriminiz kısa bir ön incelemeden sonra ilgili birime iletilecek. Lütfen kişisel bilgi ve kırıcı ifadeler kullanmayın.',
} as const;
