/**
 * Refresh tokens rotate on every use and a reused token revokes the whole session family (K-030). When a
 * page and its parallel requests all find an expired access token, only ONE refresh call may go out per
 * refresh token; the others wait for it and briefly reuse its answer (K-070).
 *
 * In-process only: with several panel instances behind a load balancer, sessions must be sticky (or this
 * moves to Redis). Documented in K-070.
 */
export function createSingleFlight<T>(
  run: (key: string) => Promise<T>,
  { graceMs = 30_000, now = () => Date.now() }: { graceMs?: number; now?: () => number } = {},
) {
  const inFlight = new Map<string, Promise<T>>();
  const recent = new Map<string, { value: T; at: number }>();

  return async function once(key: string): Promise<T> {
    const done = recent.get(key);
    if (done && now() - done.at < graceMs) return done.value;
    if (done) recent.delete(key);

    const pending = inFlight.get(key);
    if (pending) return pending;

    const promise = run(key)
      .then((value) => {
        recent.set(key, { value, at: now() });
        for (const [k, v] of recent) if (now() - v.at >= graceMs) recent.delete(k);
        return value;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, promise);
    return promise;
  };
}
