import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import IORedis from 'ioredis';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { RateLimiter } from './rate-limiter';

/**
 * Global shared rate limiter (K-125). Uses REDIS_URL like the job queue (K-054); without it every
 * limiter runs on its own fallback. Never blocks start-up: Redis may come up after the API.
 */
@Global()
@Module({
  providers: [
    {
      provide: RateLimiter,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): RateLimiter => {
        const url = config.get('REDIS_URL', { infer: true });
        const clock: Clock = new SystemClock();
        const secret = config.get('OTP_PEPPER', { infer: true });
        if (!url || config.get('NODE_ENV', { infer: true }) === 'test') return new RateLimiter(null, clock, secret);
        const redis = new IORedis(url, {
          // Fail fast instead of queueing: a request must not wait for Redis to come back.
          enableOfflineQueue: false,
          maxRetriesPerRequest: 0,
          commandTimeout: 250,
          connectTimeout: 2000,
          retryStrategy: (times) => Math.min(times * 500, 10_000),
        });
        const logger = new Logger('RateLimitRedis');
        let down = false;
        redis.on('error', (err: Error) => {
          if (!down) logger.warn(`Redis: ${err.message}`);
          down = true;
        });
        redis.on('ready', () => {
          if (down) logger.log('Redis rate limiter connected again');
          down = false;
        });
        return new RateLimiter(redis, clock, secret);
      },
    },
  ],
  exports: [RateLimiter],
})
export class RateLimitModule {}
