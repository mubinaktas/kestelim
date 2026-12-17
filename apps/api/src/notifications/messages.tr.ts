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
  eventReminder: (title: string, startsAt: Date, venue: string) => ({
    title: 'Etkinlik hatırlatması',
    body: `${title}: ${TIME.format(startsAt)}, ${venue}.`,
  }),
  eventCancelled: (title: string, startsAt: Date, reason: string) => ({
    title: 'Etkinlik iptal edildi',
    body: `${TIME.format(startsAt)} tarihli "${title}" etkinliği iptal edildi: ${reason}`,
  }),
  eventRescheduled: (title: string, startsAt: Date, venue: string) => ({
    title: 'Etkinliğin saati ya da yeri değişti',
    body: `"${title}" artık ${TIME.format(startsAt)}, ${venue}.`,
  }),
  outage: (title: string, startsAt: Date, endsAt: Date | null, planned: boolean) => ({
    title: planned ? `Planlı kesinti: ${title}` : `Kesinti: ${title}`,
    body: endsAt
      ? `${TIME.format(startsAt)} – ${TIME.format(endsAt)} arası. Ayrıntılar uygulamada.`
      : `${TIME.format(startsAt)} itibarıyla. Bitiş saati henüz belli değil; ayrıntılar uygulamada.`,
  }),
};
