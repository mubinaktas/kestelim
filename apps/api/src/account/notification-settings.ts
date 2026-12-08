/**
 * Push notification preferences (CLAUDE.md §6, §10.1). Optional, informational topics are
 * OFF until the user turns them on (explicit consent); notifications that are part of a service
 * the user started (their appointment, their complaint) are ON. Emergency alerts cannot be
 * turned off. docs/KARARLAR.md K-029.
 */
export interface NotificationSettings {
  appointmentReminders: boolean;
  complaintUpdates: boolean;
  announcements: boolean;
  outages: boolean;
  events: boolean;
  marketDay: boolean;
  pharmacyMorning: boolean;
  /** Always true (afet/acil durum). */
  emergency: true;
}

export const NOTIFICATION_TOPICS = [
  'appointmentReminders',
  'complaintUpdates',
  'announcements',
  'outages',
  'events',
  'marketDay',
  'pharmacyMorning',
] as const;
export type NotificationTopic = (typeof NOTIFICATION_TOPICS)[number];

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  appointmentReminders: true,
  complaintUpdates: true,
  announcements: false,
  outages: false,
  events: false,
  marketDay: false,
  pharmacyMorning: false,
  emergency: true,
};

/** Reads whatever is stored in users.notif_prefs, ignoring unknown keys and bad values. */
export function parseNotificationSettings(stored: unknown): NotificationSettings {
  const out: NotificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS };
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    for (const topic of NOTIFICATION_TOPICS) {
      const v = (stored as Record<string, unknown>)[topic];
      if (typeof v === 'boolean') out[topic] = v;
    }
  }
  return out;
}
