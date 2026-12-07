import { Logger } from '@nestjs/common';
import { maskPhone } from '../common/phone';
import { SmsMessage, SmsProvider } from './sms-provider';

/**
 * Development/test provider: writes the SMS body (including the OTP) to the log instead of sending.
 * Refused at boot when NODE_ENV=production (see config/env.ts).
 */
export class ConsoleSmsProvider extends SmsProvider {
  readonly name = 'console';
  private readonly logger = new Logger('ConsoleSmsProvider');

  send(message: SmsMessage): Promise<void> {
    this.logger.log(`[DEV SMS] to=${maskPhone(message.to)} body="${message.body}"`);
    return Promise.resolve();
  }
}
