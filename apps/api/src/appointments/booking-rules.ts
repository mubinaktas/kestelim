/**
 * Per-service booking rules (CLAUDE.md §6.3 "ayarlanabilir"), stored in services.booking_rules.
 * Defaults are assumptions until the municipality confirms them (docs/KARARLAR.md K-031).
 */
export interface BookingRules {
  /** Active (BOOKED) appointments per user for this service. */
  maxActivePerService: number;
  /** Active appointments per user across all services. */
  maxActiveTotal: number;
  /** Appointments per user on the same local day, across services. */
  maxPerDay: number;
  /** Cancel / reschedule allowed until this many minutes before the start. */
  cancelMinMinutes: number;
  /** How far ahead slots can be booked. */
  bookAheadDays: number;
  /** A slot must start at least this many minutes from now. */
  minLeadMinutes: number;
  /** This many no-shows within `noShowWindowDays` → booking blocked for `noShowBlockDays` after the last one. */
  noShowLimit: number;
  noShowWindowDays: number;
  noShowBlockDays: number;
}

export const DEFAULT_BOOKING_RULES: BookingRules = {
  maxActivePerService: 1,
  maxActiveTotal: 3,
  maxPerDay: 2,
  cancelMinMinutes: 120,
  bookAheadDays: 30,
  minLeadMinutes: 15,
  noShowLimit: 2,
  noShowWindowDays: 90,
  noShowBlockDays: 30,
};

const LIMITS: Record<keyof BookingRules, [number, number]> = {
  maxActivePerService: [1, 10],
  maxActiveTotal: [1, 20],
  maxPerDay: [1, 10],
  cancelMinMinutes: [0, 7 * 24 * 60],
  bookAheadDays: [1, 180],
  minLeadMinutes: [0, 7 * 24 * 60],
  noShowLimit: [1, 20],
  noShowWindowDays: [1, 365],
  noShowBlockDays: [0, 365],
};

/** Stored JSON → rules; unknown keys ignored, out-of-range or non-integer values fall back. */
export function parseBookingRules(stored: unknown): BookingRules {
  const out: BookingRules = { ...DEFAULT_BOOKING_RULES };
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    for (const key of Object.keys(LIMITS) as (keyof BookingRules)[]) {
      const v = (stored as Record<string, unknown>)[key];
      const [min, max] = LIMITS[key];
      if (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) out[key] = v;
    }
  }
  return out;
}

export function validateBookingRules(input: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const [k, v] of Object.entries(input)) {
    const limits = LIMITS[k as keyof BookingRules];
    if (!limits) errors.push(`${k}: unknown rule`);
    else if (typeof v !== 'number' || !Number.isInteger(v) || v < limits[0] || v > limits[1]) {
      errors.push(`${k}: integer between ${limits[0]} and ${limits[1]}`);
    }
  }
  return errors;
}
