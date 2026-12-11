/**
 * User-facing Turkish texts produced by the API (error messages, SMS bodies).
 * Clients map `code` to their own localized strings; `message` is a safe fallback.
 */
export const ERROR_MESSAGES_TR = {
  VALIDATION_FAILED: 'Gönderilen bilgilerde eksik ya da hatalı alan var.',
  PAYLOAD_TOO_LARGE: 'Gönderilen bilgi çok büyük. Lütfen metni kısaltıp tekrar deneyin.',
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
  SLOT_FULL: 'Bu saat doldu. Lütfen başka bir saat seçin.',
  SLOT_NOT_AVAILABLE: 'Bu saat artık randevuya açık değil. Lütfen başka bir saat seçin.',
  APPOINTMENT_LIMIT: 'Bu hizmet için zaten aktif bir randevunuz var ya da randevu sınırına ulaştınız.',
  APPOINTMENT_BLOCKED: 'Son randevularınıza gelinmediği için bir süre yeni randevu alamıyorsunuz. Lütfen belediyeyi arayın.',
  CANCEL_TOO_LATE: 'Randevu saatine çok az kaldığı için uygulamadan iptal ya da değişiklik yapılamıyor. Lütfen birimi arayın.',
  APPOINTMENT_NOT_ACTIVE: 'Bu randevu iptal edilmiş ya da tamamlanmış.',
  IDEMPOTENCY_KEY_REQUIRED: 'İstek tekrar koruması anahtarı eksik. Lütfen uygulamayı güncelleyin.',
  IDEMPOTENCY_KEY_REUSED: 'Bu istek anahtarı başka bir randevu için kullanılmış.',
  INVALID_DATE_RANGE: 'Tarih aralığı geçersiz.',
  CHECKIN_CODE_MISMATCH: 'Randevu kodu eşleşmiyor. Lütfen kodu ya da QR kodunu yeniden kontrol edin.',
  CHECKIN_WRONG_DAY: 'Bu randevu bugün için değil.',
  NO_SHOW_TOO_EARLY: 'Randevu saati gelmeden "gelmedi" işaretlenemez.',
  UNIT_NAME_TAKEN: 'Bu adla bir kayıt zaten var.',
  INVALID_TEMPLATE: 'Çalışma şablonu geçersiz (saat aralığı, süre ya da tarih hatalı).',
  INVALID_BOOKING_RULES: 'Randevu kuralları geçersiz.',
  LIBRARY_WINDOW_INVALID: 'Seçtiğiniz saat aralığı kütüphane kurallarına uymuyor (açık saatler, en uzun süre ya da yarım saatlik dilimler).',
  LIBRARY_DAY_NOT_OPEN: 'Bu gün için henüz rezervasyon açılmadı ya da geçmiş bir saat seçtiniz.',
  LIBRARY_RESOURCE_TAKEN: 'Bu masa/oda seçtiğiniz saatte dolu. Lütfen başka bir yer ya da saat seçin.',
  LIBRARY_NO_FREE_RESOURCE: 'Seçtiğiniz saatte uygun boş yer kalmadı. Lütfen başka bir saat deneyin.',
  LIBRARY_DAILY_LIMIT: 'Bu gün için kişi başı rezervasyon süresini doldurdunuz.',
  LIBRARY_OVERLAP: 'Aynı saatlerde başka bir rezervasyonunuz var.',
  LIBRARY_BLOCKED: 'Rezervasyonlarınıza gelinmediği için bir süre yeni rezervasyon yapamıyorsunuz.',
  LIBRARY_CHECKIN_WINDOW: 'Giriş yalnızca rezervasyon saatinden 5 dakika önce ile 15 dakika sonrası arasında yapılabilir.',
  INVALID_CREDENTIALS: 'E-posta adresi ya da parola hatalı.',
  STAFF_ACCOUNT_LOCKED: 'Çok fazla hatalı deneme yapıldı. Hesap geçici olarak kilitlendi; lütfen daha sonra tekrar deneyin.',
  CHALLENGE_INVALID: 'Giriş adımının süresi doldu. Lütfen e-posta ve parolanızla yeniden giriş yapın.',
  TOTP_INVALID: 'Doğrulama kodu hatalı ya da daha önce kullanılmış.',
  TOTP_ALREADY_ENABLED: 'İki adımlı doğrulama bu hesapta zaten etkin.',
  PASSWORD_POLICY: 'Parola yeterince güçlü değil. En az 12 karakter kullanın; kişisel bilgiler ve yaygın parolalar kabul edilmez.',
  EMAIL_TAKEN: 'Bu e-posta adresiyle kayıtlı bir personel hesabı zaten var.',
  ROLE_NOT_ALLOWED: 'Bu rolü atama yetkiniz yok.',
  SELF_CHANGE_NOT_ALLOWED: 'Kendi rolünüzü ya da hesap durumunuzu buradan değiştiremezsiniz.',
  KVKK_VERSION_MISMATCH: 'Aydınlatma metni güncellendi. Lütfen güncel metni okuyup yeniden onaylayın.',
  KVKK_CONSENT_REQUIRED: 'Devam etmek için aydınlatma metnini onaylamanız gerekiyor.',
  NEIGHBORHOOD_NOT_FOUND: 'Seçtiğiniz mahalle bulunamadı. Lütfen listeden seçin.',
  PHARMACY_SOURCE_MANAGED:
    'Bu eczanenin bilgileri resmî kaynaktan otomatik güncelleniyor; burada değiştirilemez. Nöbet saatini elle girebilirsiniz.',
  SHIFT_INVALID: 'Nöbet saatleri geçersiz. Bitiş başlangıçtan sonra olmalı ve nöbet en fazla 48 saat sürmeli.',
  SHIFT_CONFLICT: 'Bu eczane için aynı başlangıç saatinde elle girilmiş bir nöbet zaten var.',
  SHIFT_NOT_MANUAL: 'Bu nöbet resmî kaynaktan geldi; düzeltmek için aynı başlangıç saatiyle elle nöbet girin.',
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
  PUSH_AUDIENCE_INVALID: 'Hedef kitle eksik ya da hatalı. Mahalle, kişi ya da birim seçimini kontrol edin.',
  PUSH_SCHEDULE_INVALID: 'Gönderim zamanı geçmişte ya da 30 günden ileride olamaz.',
  PUSH_CAMPAIGN_NOT_CANCELLABLE: 'Bu bildirim gönderimi tamamlandığı ya da iptal edildiği için durdurulamaz.',

  MARKET_RULE_EXISTS: 'Bu pazar için aynı gün ve aynı başlangıç tarihli bir takvim kuralı zaten var. Var olan kuralı düzenleyin.',
  MARKET_EXCEPTION_EXISTS: 'Bu pazar için o güne ait bir değişiklik (iptal / taşınma / saat) zaten girilmiş. Var olanı düzenleyin.',
  NEIGHBORHOOD_NAME_TAKEN: 'Bu adla kayıtlı bir mahalle zaten var.',
  ANNOUNCEMENT_PUSH_SENT: 'Bu duyurunun bildirimi gönderildi; bildirim geri alınamaz.',

  LIBRARY_EVENT_CLOSED: 'Bu etkinliğe kayıt şu anda açık değil: kayıt henüz açılmadı, etkinlik başladı ya da iptal edildi.',
  LIBRARY_EVENT_FULL: 'Etkinlikte ve bekleme listesinde yer kalmadı.',
  LIBRARY_EVENT_ALREADY_REGISTERED: 'Bu etkinliğe zaten kaydınız ya da bekleme listesinde yeriniz var.',
  LIBRARY_EVENT_SEATS_INVALID: 'Bir kayıtla bu etkinlik için izin verilenden fazla yer ayıramazsınız.',
  LIBRARY_EVENT_CHECKIN_WINDOW: 'Etkinlik girişi başlangıçtan 30 dakika önce açılır ve etkinlik bitince kapanır.',
  LIBRARY_EVENT_CAPACITY_TOO_LOW: 'Kontenjan, şu an kayıtlı kişi sayısının altına düşürülemez.',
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
