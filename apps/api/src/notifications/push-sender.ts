import { Injectable, Logger } from '@nestjs/common';

export interface PushMessage {
  title: string;
  body: string;
  /** Deep-link data for the app, e.g. { type: 'appointment', id }. Never personal data. */
  data: Record<string, string>;
}

export interface PushResult {
  sent: number;
  /** Tokens the provider reported as dead; callers clear them. */
  invalidTokens: string[];
}

/**
 * Push transport (FCM; APNs through FCM on iOS — CLAUDE.md §3.1). The Firebase project and
 * service account are not set up yet (docs/KARARLAR.md K-032), so the default implementation
 * only logs; the FCM adapter plugs in here without touching callers.
 */
export abstract class PushSender {
  abstract send(tokens: string[], message: PushMessage): Promise<PushResult>;
}

@Injectable()
export class LogPushSender extends PushSender {
  private readonly logger = new Logger('PushSender');

  send(tokens: string[], message: PushMessage): Promise<PushResult> {
    this.logger.log(`[DEV PUSH] to ${tokens.length} device(s): ${message.title} — ${JSON.stringify(message.data)}`);
    return Promise.resolve({ sent: tokens.length, invalidTokens: [] });
  }
}

export class RecordingPushSender extends PushSender {
  readonly sent: { tokens: string[]; message: PushMessage }[] = [];
  send(tokens: string[], message: PushMessage): Promise<PushResult> {
    this.sent.push({ tokens, message });
    return Promise.resolve({ sent: tokens.length, invalidTokens: [] });
  }
}
