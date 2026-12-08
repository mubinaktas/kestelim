/** Tunable citizen-side rules (docs/KARARLAR.md K-041). */
export interface ComplaintRules {
  /** Max complaints one citizen may submit in a rolling 24 h (spam / abuse guard). */
  maxPerUserPerDay: number;
  /** A resolved complaint can be reopened this many days after resolution. */
  reopenWindowDays: number;
  /** After this many reopens the citizen is asked to call the municipality instead. */
  maxReopens: number;
  /** Duplicate suggestion: same category, open, within this distance … */
  similarRadiusMeters: number;
  /** … and created within this many days (CLAUDE.md §6.4: 14). */
  similarWindowDays: number;
  /** "Ben de yaşıyorum" count at which a NORMAL/LOW complaint is raised to HIGH priority. */
  supportsForHighPriority: number;
  /** Second escalation (to the administration) this many hours after the SLA was missed. */
  secondEscalationAfterHours: number;
  /** A resolved complaint the citizen neither rated nor reopened closes itself after this many days. */
  autoCloseResolvedAfterDays: number;
}

export const COMPLAINT_RULES = Symbol('COMPLAINT_RULES');

export const DEFAULT_COMPLAINT_RULES: ComplaintRules = {
  maxPerUserPerDay: 10,
  reopenWindowDays: 14,
  maxReopens: 3,
  similarRadiusMeters: 150,
  similarWindowDays: 14,
  supportsForHighPriority: 5,
  secondEscalationAfterHours: 48,
  autoCloseResolvedAfterDays: 14,
};
