import { tr } from '../../messages/tr.ts';

/** Error body every API endpoint returns (docs/API.md "Hata formatı"). */
export type ApiError = {
  code: string;
  message?: string;
  requestId?: string;
  details?: Record<string, unknown>;
};

export function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && typeof (value as { code?: unknown }).code === 'string';
}

const ISTANBUL_TIME = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });

/**
 * Turkish text for an API error code. The panel decides by `code`; the API's own `message` is only a fallback
 * for codes this panel does not know yet, so a new API error still shows something meaningful.
 */
export function errorMessage(error: ApiError | null | undefined): string {
  const e = tr.errors;
  if (!error) return e.generic;
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return e.invalidCredentials;
    case 'STAFF_ACCOUNT_LOCKED': {
      const until = typeof error.details?.lockedUntil === 'string' ? Date.parse(error.details.lockedUntil) : Number.NaN;
      return Number.isNaN(until) ? e.locked : e.lockedUntil.replace('{time}', ISTANBUL_TIME.format(until));
    }
    case 'CHALLENGE_INVALID':
      return e.challengeExpired;
    case 'TOTP_INVALID':
      return e.totpInvalid;
    case 'TOTP_ALREADY_ENABLED':
      return e.totpAlreadyEnabled;
    case 'PASSWORD_POLICY':
      return e.passwordPolicy;
    case 'UNAUTHENTICATED':
    case 'REFRESH_INVALID':
    case 'REFRESH_REUSED':
      return e.sessionExpired;
    case 'FORBIDDEN':
      return e.forbidden;
    case 'ACCOUNT_DISABLED':
      return e.accountDisabled;
    case 'RATE_LIMITED':
      return e.rateLimited;
    case 'VALIDATION_FAILED':
      return e.validation;
    case 'EMAIL_TAKEN':
      return e.emailTaken;
    case 'ROLE_NOT_ALLOWED':
      return e.roleNotAllowed;
    case 'SELF_CHANGE_NOT_ALLOWED':
      return e.selfChange;
    case 'NOT_FOUND':
      return e.notFound;
    case 'SHIFT_CONFLICT':
      return e.shiftConflict;
    case 'SHIFT_INVALID':
      return e.shiftInvalid;
    case 'SHIFT_NOT_MANUAL':
      return e.shiftNotManual;
    case 'PHARMACY_SOURCE_MANAGED':
      return e.pharmacySourceManaged;
    case 'CHECKIN_CODE_MISMATCH':
      return e.checkinMismatch;
    case 'CHECKIN_WRONG_DAY':
      return e.checkinWrongDay;
    case 'NO_SHOW_TOO_EARLY':
      return e.noShowEarly;
    case 'APPOINTMENT_NOT_ACTIVE':
      return e.appointmentNotActive;
    case 'SLOT_FULL':
      return e.slotFull;
    case 'SLOT_NOT_AVAILABLE':
      return e.slotNotAvailable;
    case 'APPOINTMENT_LIMIT':
      return e.appointmentLimit;
    case 'APPOINTMENT_BLOCKED':
      return e.appointmentBlocked;
    case 'PHONE_INVALID':
      return e.phoneInvalid;
    case 'UNIT_NAME_TAKEN':
      return e.nameTaken;
    case 'INVALID_TEMPLATE':
      return e.invalidTemplate;
    case 'INVALID_BOOKING_RULES':
      return e.invalidBookingRules;
    case 'INVALID_DATE_RANGE':
      return e.invalidDateRange;
    case 'COMPLAINT_STATE_INVALID':
      return e.complaintStateInvalid;
    case 'COMPLAINT_MESSAGE_REQUIRED':
      return e.complaintMessageRequired;
    case 'COMPLAINT_ASSIGNEE_INVALID':
      return e.complaintAssigneeInvalid;
    case 'MEDIA_LIMIT_REACHED':
      return e.mediaLimit;
    case 'MEDIA_TYPE_UNSUPPORTED':
      return e.mediaUnsupported;
    case 'MEDIA_UNAVAILABLE':
      return e.mediaUnavailable;
    case 'COMPLAINT_CATEGORY_REDIRECTED':
      return e.categoryRedirected;
    case 'COMPLAINT_CATEGORY_INVALID':
      return e.categoryInvalid;
    case 'DATE_RANGE_INVALID':
      return e.dateRangeInvalid;
    case 'LIBRARY_CHECKIN_WINDOW':
      return e.libraryCheckinWindow;
    case 'CSRF_FAILED':
      return e.csrf;
    case 'API_UNREACHABLE':
      return e.apiUnreachable;
    default:
      return e.byCode[error.code] ?? (error.message?.trim() || e.generic);
  }
}

/** Human-readable password policy violations (`details.violations` of PASSWORD_POLICY). */
export function passwordViolations(error: ApiError | null | undefined): string[] {
  const raw = error?.details?.violations;
  if (!Array.isArray(raw)) return [];
  const known = tr.errors.passwordViolations as Record<string, string>;
  return raw.filter((v): v is string => typeof v === 'string').map((v) => known[v] ?? v);
}
