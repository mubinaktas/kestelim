export interface SmsMessage {
  /** E.164 phone number, e.g. +905321234567 */
  to: string;
  body: string;
}

/**
 * Adapter boundary for SMS vendors (CLAUDE.md §5.1). A Turkish provider (Netgsm, İleti Merkezi,
 * Verimor, …) is plugged in by implementing this class — the rest of the app never changes.
 */
export abstract class SmsProvider {
  abstract readonly name: string;
  /** Resolves when the vendor accepted the message; rejects on any failure. */
  abstract send(message: SmsMessage): Promise<void>;
}

export class SmsUnavailableError extends Error {
  constructor(public readonly causes: unknown[]) {
    super('All SMS providers failed');
  }
}
