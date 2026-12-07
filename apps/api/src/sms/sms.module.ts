import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { ConsoleSmsProvider } from './console-sms.provider';
import { FailoverSmsProvider } from './failover-sms.provider';
import { SmsProvider } from './sms-provider';

function createProvider(name: Env['SMS_PROVIDER']): SmsProvider {
  switch (name) {
    case 'console':
      return new ConsoleSmsProvider();
    // TODO(SMS): add Turkish vendor adapters here once a provider and contract are chosen (docs/KARARLAR.md K-013).
  }
}

@Module({
  providers: [
    {
      provide: SmsProvider,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): SmsProvider => {
        const primary = createProvider(config.get('SMS_PROVIDER', { infer: true }));
        const fallbackName = config.get('SMS_FALLBACK_PROVIDER', { infer: true });
        return fallbackName ? new FailoverSmsProvider([primary, createProvider(fallbackName)]) : primary;
      },
    },
  ],
  exports: [SmsProvider],
})
export class SmsModule {}
