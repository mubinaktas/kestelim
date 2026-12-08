import { Logger } from '@nestjs/common';

export interface OpsAlert {
  /** Short machine-friendly origin, e.g. "pharmacy-ingestion". */
  origin: string;
  title: string;
  detail: string;
}

/**
 * Operator alerts (scraper broke, SMS provider down …). CLAUDE.md §6.5 asks for e-mail / Telegram /
 * Slack; those become adapters behind this class. Alerts must never contain personal data.
 */
export abstract class AlertNotifier {
  abstract notify(alert: OpsAlert): Promise<void>;
}

export class LogAlertNotifier extends AlertNotifier {
  private readonly logger = new Logger('Alert');

  notify(alert: OpsAlert): Promise<void> {
    this.logger.error(`[${alert.origin}] ${alert.title}: ${alert.detail}`);
    return Promise.resolve();
  }
}
