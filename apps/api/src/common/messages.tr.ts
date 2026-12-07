/**
 * User-facing Turkish texts produced by the API (error messages, SMS bodies).
 * Clients map `code` to their own localized strings; `message` is a safe fallback.
 */
export const ERROR_MESSAGES_TR = {
  VALIDATION_FAILED: 'Gönderilen bilgilerde eksik ya da hatalı alan var.',
  PHONE_INVALID: 'Lütfen geçerli bir cep telefonu numarası girin (ör. 0532 123 45 67).',
  OTP_RATE_LIMITED: 'Çok fazla kod istediniz. Lütfen bir süre sonra tekrar deneyin.',
  OTP_INVALID: 'Kod hatalı. Lütfen SMS ile gelen 6 haneli kodu kontrol edin.',
  OTP_EXPIRED: 'Kodun süresi doldu. Lütfen yeni bir kod isteyin.',
  OTP_TOO_MANY_ATTEMPTS: 'Çok fazla hatalı deneme yapıldı. Lütfen yeni bir kod isteyin.',
  SMS_UNAVAILABLE: 'SMS şu anda gönderilemiyor. Lütfen birkaç dakika sonra tekrar deneyin.',
  REFRESH_INVALID: 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.',
  REFRESH_REUSED: 'Güvenlik nedeniyle oturumunuz kapatıldı. Lütfen tekrar giriş yapın.',
  ACCOUNT_DISABLED: 'Hesabınız şu anda kullanıma kapalı. Lütfen belediye ile iletişime geçin.',
  UNAUTHENTICATED: 'Bu işlem için giriş yapmanız gerekiyor.',
  FORBIDDEN: 'Bu işlem için yetkiniz yok.',
  RATE_LIMITED: 'Çok fazla istek gönderildi. Lütfen bir süre sonra tekrar deneyin.',
  NOT_FOUND: 'Aradığınız kayıt bulunamadı.',
  IDEMPOTENCY_KEY_REQUIRED: 'İstek tanımlayıcısı eksik. Lütfen uygulamayı güncelleyip tekrar deneyin.',
  COMPLAINT_CATEGORY_INVALID: 'Seçtiğiniz konu artık kullanılmıyor. Lütfen listeden yeniden seçin.',
  COMPLAINT_CATEGORY_REDIRECTED: 'Bu konu belediyenin değil, başka bir kurumun sorumluluğunda. Lütfen o kurumla iletişime geçin.',
  COMPLAINT_RATE_LIMITED: 'Bugün çok sayıda bildirim gönderdiniz. Lütfen yarın tekrar deneyin ya da belediyeyi arayın.',
  COMPLAINT_STATE_INVALID: 'Bu işlem bildiriminizin şu anki durumunda yapılamıyor. Sayfayı yenileyip tekrar deneyin.',
  COMPLAINT_REOPEN_EXPIRED: 'Yeniden açma süresi doldu. Sorun sürüyorsa lütfen yeni bir bildirim gönderin.',
  COMPLAINT_ASSIGNEE_INVALID: 'Seçilen personel bu birimde görevli değil.',
  COMPLAINT_MESSAGE_REQUIRED: 'Bu işlem için vatandaşa bir açıklama yazmalısınız.',
  MEDIA_TOO_LARGE: 'Fotoğraf çok büyük. Lütfen 8 MB’tan küçük bir fotoğraf seçin.',
  MEDIA_TYPE_UNSUPPORTED: 'Bu dosya türü desteklenmiyor. Lütfen JPEG, PNG ya da WebP fotoğraf gönderin.',
  MEDIA_LIMIT_REACHED: 'Bir bildirime en fazla 5 fotoğraf eklenebilir.',
  MEDIA_UNAVAILABLE: 'Fotoğraf şu anda yüklenemiyor. Bildiriminiz fotoğrafsız kaydedilebilir; fotoğrafı daha sonra ekleyebilirsiniz.',
  DATE_RANGE_INVALID: 'Tarih aralığı geçersiz. Başlangıç bitişten sonra olamaz ve aralık en fazla bir yıl olabilir.',
  COMPLAINT_REOPEN_LIMIT: 'Bu bildirim çok kez yeniden açıldı. Lütfen belediyeyi telefonla arayın.',
  INTERNAL_ERROR: 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES_TR;

export const SMS_TEMPLATES_TR = {
  otp: (code: string, ttlMinutes: number) =>
    `KESTELİM doğrulama kodunuz: ${code}. Kod ${ttlMinutes} dakika geçerlidir. Bu kodu kimseyle paylaşmayın.`,
};
