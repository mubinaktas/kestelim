/**
 * Fixed-window counter, in process. Good enough as a first line for the panel login (few users,
 * one or two replicas); the per-account lockout in the database is the real brake. Moves to Redis
 * with the shared rate limiter (docs/KARARLAR.md K-006, K-030).
 */
export class FixedWindowRateLimiter {
  private readonly windows = new Map<string, { start: number; count: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Counts a hit; false when the key is over the limit in the current window. */
  hit(key: string, now: Date): boolean {
    const t = now.getTime();
    const w = this.windows.get(key);
    if (!w || t - w.start >= this.windowMs) {
      this.windows.set(key, { start: t, count: 1 });
      if (this.windows.size > 10_000) this.evict(t);
      return true;
    }
    w.count += 1;
    return w.count <= this.limit;
  }

  private evict(t: number): void {
    for (const [k, w] of this.windows) if (t - w.start >= this.windowMs) this.windows.delete(k);
  }
}
