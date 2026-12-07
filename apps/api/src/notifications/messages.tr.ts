/** Turkish push texts (CLAUDE.md §0.7: user-facing text lives in one place, not inline). */
const TIME = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export const PUSH_TR = {
  appointmentCancelledByUnit: (service: string, startsAt: Date, reason: string) => ({
    title: 'Randevunuz iptal edildi',
    body: `${TIME.format(startsAt)} tarihli ${service} randevunuz birim tarafından iptal edildi: ${reason}. Uygulamadan yeni bir saat seçebilirsiniz.`,
  }),
  appointmentReminderDay: (service: string, startsAt: Date) => ({
    title: 'Yarın randevunuz var',
    body: `${service} randevunuz ${TIME.format(startsAt)}. Gerekli belgeleri yanınıza almayı unutmayın.`,
  }),
  appointmentReminderHour: (service: string, startsAt: Date) => ({
    title: 'Randevunuz yaklaşıyor',
    body: `${service} randevunuz ${TIME.format(startsAt)}. Randevu kodunuz uygulamada.`,
  }),
  appointmentBookedByStaff: (service: string, startsAt: Date) => ({
    title: 'Randevunuz oluşturuldu',
    body: `${service} için ${TIME.format(startsAt)} randevunuz belediye tarafından oluşturuldu.`,
  }),
};
