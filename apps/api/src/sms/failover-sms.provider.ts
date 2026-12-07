import { Logger } from '@nestjs/common';
import { maskPhone } from '../common/phone';
import { SmsMessage, SmsProvider, SmsUnavailableError } from './sms-provider';

/** Tries providers in order; the first success wins (CLAUDE.md §5.1 fallback plan). */
export class FailoverSmsProvider extends SmsProvider {
  readonly name: string;
  private readonly logger = new Logger('FailoverSmsProvider');

  constructor(private readonly providers: SmsProvider[]) {
    super();
    if (providers.length === 0) throw new Error('FailoverSmsProvider needs at least one provider');
    this.name = `failover(${providers.map((p) => p.name).join(',')})`;
  }

  async send(message: SmsMessage): Promise<void> {
    const causes: unknown[] = [];
    for (const provider of this.providers) {
      try {
        await provider.send(message);
        if (causes.length > 0) {
          this.logger.warn(`SMS delivered via fallback provider=${provider.name} to=${maskPhone(message.to)}`);
        }
        return;
      } catch (err) {
        causes.push(err);
        this.logger.warn(
          `SMS provider=${provider.name} failed for to=${maskPhone(message.to)}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    throw new SmsUnavailableError(causes);
  }
}
