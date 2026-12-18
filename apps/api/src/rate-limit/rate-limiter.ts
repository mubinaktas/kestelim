import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type IORedis from 'ioredis';
import { Clock } from '../common/clock';
import { hmacSha256Hex } from '../common/crypto';

export interface RateLimitDecision {
  allowed: boolean;
  /** Hits in the current window, this one included. */
  count: number;
  /** Milliseconds until the window resets. */
  resetMs: number;
  /** "redis" = shared by every API replica; "memory" = this process only (fallback). */
  backend: 'redis' | 'memory';
}

/**
 * Fixed-window counters shared by all API replicas through Redis (docs/KARARLAR.md K-125, replaces
 * the per-process limiter of K-030 and the count-then-insert of K-006).
 *
 *  - INCR + PEXPIRE in one Lua script: atomic, so concurrent requests can never overshoot the limit.
 *  - Keys never hold a phone number or IP in clear: `kestelim:rl:<scope>:<HMAC(secret, id)>`.
 *  - Redis unset, down or slow (commands fail fast, no offline queue) → `hitShared` answers null and
 *    `hit` falls back to an in-process window. Callers with a better fallback (OTP: database count,
 *    correct across replicas) use `hitShared` directly.
 */
@Injectable()
export class RateLimiter implements OnModuleDestroy {
  private readonly logger = new Logger(RateLimiter.name);
  private readonly memory: MemoryWindows;
  private lastWarnAt = 0;

  /** For /health/ready (K-112): `off` = no REDIS_URL, the limiter runs on its fallbacks by design. */
  redisState(): 'up' | 'down' | 'off' {
    if (!this.redis) return 'off';
    return this.redis.status === 'ready' ? 'up' : 'down';
  }

  constructor(
    private readonly redis: IORedis | null,
    private readonly clock: Clock,
    private readonly keySecret: string,
  ) {
    this.memory = new MemoryWindows(clock);
  }

  get shared(): boolean {
    return this.redis !== null && this.redis.status === 'ready';
  }

  /** Shared decision, or the in-process fallback when Redis cannot answer. */
  async hit(scope: string, id: string, limit: number, windowMs: number): Promise<RateLimitDecision> {
    return (await this.hitShared(scope, id, limit, windowMs)) ?? this.memory.hit(this.key(scope, id), limit, windowMs);
  }

  /** Shared decision through Redis; null when Redis is not configured or does not answer. */
  async hitShared(scope: string, id: string, limit: number, windowMs: number): Promise<RateLimitDecision | null> {
    if (!this.redis) return null;
    try {
      const [count, ttl] = (await this.redis.eval(HIT_SCRIPT, 1, this.key(scope, id), String(windowMs))) as [number, number];
      return { allowed: count <= limit, count, resetMs: ttl > 0 ? ttl : windowMs, backend: 'redis' };
    } catch (err) {
      this.warn(err);
      return null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) await this.redis.quit().catch(() => undefined);
  }

  private key(scope: string, id: string): string {
    return `kestelim:rl:${scope}:${hmacSha256Hex(this.keySecret, `${scope}:${id}`).slice(0, 32)}`;
  }

  /** At most one warning a minute: a Redis outage must not flood the log on every request. */
  private warn(err: unknown): void {
    const now = this.clock.now().getTime();
    if (now - this.lastWarnAt < 60_000) return;
    this.lastWarnAt = now;
    this.logger.warn(`Redis rate limiter unavailable, using fallback: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** KEYS[1] counter, ARGV[1] window ms → { count, remaining ttl ms }. The first hit opens the window. */
const HIT_SCRIPT = `
local c = redis.call('INCR', KEYS[1])
if c == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local t = redis.call('PTTL', KEYS[1])
if t < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); t = tonumber(ARGV[1]) end
return { c, t }
`;

/** In-process fixed windows (fallback; formerly staff-auth/rate-limiter.ts). Bounded in size. */
export class MemoryWindows {
  private readonly windows = new Map<string, { start: number; count: number }>();

  constructor(private readonly clock: Clock) {}

  hit(key: string, limit: number, windowMs: number): RateLimitDecision {
    const t = this.clock.now().getTime();
    let w = this.windows.get(key);
    if (!w || t - w.start >= windowMs) {
      w = { start: t, count: 0 };
      this.windows.set(key, w);
      if (this.windows.size > 10_000) this.evict(t, windowMs);
    }
    w.count += 1;
    return { allowed: w.count <= limit, count: w.count, resetMs: w.start + windowMs - t, backend: 'memory' };
  }

  private evict(t: number, windowMs: number): void {
    for (const [k, w] of this.windows) if (t - w.start >= windowMs) this.windows.delete(k);
  }
}
