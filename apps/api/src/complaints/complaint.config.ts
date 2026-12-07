/** Tunable citizen-side rules (docs/KARARLAR.md K-041). */
export interface ComplaintRules {
  /** Max complaints one citizen may submit in a rolling 24 h (spam / abuse guard). */
  maxPerUserPerDay: number;
  /** A resolved complaint can be reopened this many days after resolution. */
  reopenWindowDays: number;
  /** After this many reopens the citizen is asked to call the municipality instead. */
  maxReopens: number;
}

export const COMPLAINT_RULES = Symbol('COMPLAINT_RULES');

export const DEFAULT_COMPLAINT_RULES: ComplaintRules = {
  maxPerUserPerDay: 10,
  reopenWindowDays: 14,
  maxReopens: 3,
};
