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
  INVALID_CREDENTIALS: 'E-posta adresi ya da parola hatalı.',
  STAFF_ACCOUNT_LOCKED: 'Çok fazla hatalı deneme yapıldı. Hesap geçici olarak kilitlendi; lütfen daha sonra tekrar deneyin.',
  CHALLENGE_INVALID: 'Giriş adımının süresi doldu. Lütfen e-posta ve parolanızla yeniden giriş yapın.',
  TOTP_INVALID: 'Doğrulama kodu hatalı ya da daha önce kullanılmış.',
  TOTP_ALREADY_ENABLED: 'İki adımlı doğrulama bu hesapta zaten etkin.',
  PASSWORD_POLICY: 'Parola yeterince güçlü değil. En az 12 karakter kullanın; kişisel bilgiler ve yaygın parolalar kabul edilmez.',
  EMAIL_TAKEN: 'Bu e-posta adresiyle kayıtlı bir personel hesabı zaten var.',
  KVKK_VERSION_MISMATCH: 'Aydınlatma metni güncellendi. Lütfen güncel metni okuyup yeniden onaylayın.',
  KVKK_CONSENT_REQUIRED: 'Devam etmek için aydınlatma metnini onaylamanız gerekiyor.',
  NEIGHBORHOOD_NOT_FOUND: 'Seçtiğiniz mahalle bulunamadı. Lütfen listeden seçin.',
  PHARMACY_SOURCE_MANAGED:
    'Bu eczanenin bilgileri resmî kaynaktan otomatik güncelleniyor; burada değiştirilemez. Nöbet saatini elle girebilirsiniz.',
  SHIFT_INVALID: 'Nöbet saatleri geçersiz. Bitiş başlangıçtan sonra olmalı ve nöbet en fazla 48 saat sürmeli.',
  SHIFT_CONFLICT: 'Bu eczane için aynı başlangıç saatinde elle girilmiş bir nöbet zaten var.',
  SHIFT_NOT_MANUAL: 'Bu nöbet resmî kaynaktan geldi; düzeltmek için aynı başlangıç saatiyle elle nöbet girin.',
  INTERNAL_ERROR: 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES_TR;

/** Other user-facing texts the API returns. */
export const APP_TEXTS_TR = {
  maintenanceDefault:
    'KESTELİM şu anda bakımda. Kısa süre içinde yeniden hizmet vereceğiz. Acil durumda 112’yi arayın.',
} as const;

export const SMS_TEMPLATES_TR = {
  otp: (code: string, ttlMinutes: number) =>
    `KESTELİM doğrulama kodunuz: ${code}. Kod ${ttlMinutes} dakika geçerlidir. Bu kodu kimseyle paylaşmayın.`,
};
