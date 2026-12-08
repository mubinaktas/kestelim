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
  STAFF_LOGIN_FAILED:
    'E-posta, parola ya da doğrulama kodu hatalı. Art arda hatalı denemelerden sonra hesap 15 dakika kilitlenir.',
  STAFF_MFA_EXPIRED: 'Doğrulama adımının süresi doldu. Lütfen yeniden giriş yapın.',
  STAFF_ENROLL_INVALID: 'Kurulum bağlantısı geçersiz ya da süresi dolmuş. Lütfen yöneticinizden yeni bağlantı isteyin.',
  PASSWORD_WEAK: 'Parola yeterince güçlü değil. En az 12 karakterli, tahmin edilmesi zor bir parola seçin.',
  TOTP_INVALID: 'Doğrulama kodu hatalı. Doğrulama uygulamasındaki güncel 6 haneli kodu girin.',
  PHARMACY_SOURCE_MANAGED:
    'Bu eczanenin bilgileri resmî kaynaktan otomatik güncelleniyor; burada değiştirilemez. Nöbet saatini elle girebilirsiniz.',
  SHIFT_INVALID: 'Nöbet saatleri geçersiz. Bitiş başlangıçtan sonra olmalı ve nöbet en fazla 48 saat sürmeli.',
  SHIFT_CONFLICT: 'Bu eczane için aynı başlangıç saatinde elle girilmiş bir nöbet zaten var.',
  SHIFT_NOT_MANUAL: 'Bu nöbet resmî kaynaktan geldi; düzeltmek için aynı başlangıç saatiyle elle nöbet girin.',
  NOT_FOUND: 'Aradığınız kayıt bulunamadı.',
  INTERNAL_ERROR: 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES_TR;

export const SMS_TEMPLATES_TR = {
  otp: (code: string, ttlMinutes: number) =>
    `KESTELİM doğrulama kodunuz: ${code}. Kod ${ttlMinutes} dakika geçerlidir. Bu kodu kimseyle paylaşmayın.`,
};
