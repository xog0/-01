/**
 * Small in-memory fixed-window rate limiter.
 * Good enough for a single server process. If the app ever runs on several
 * instances, move the counters to a shared store (e.g. Redis).
 */
type Window = { count: number; resetAt: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>();

  return {
    /** Records one attempt and reports whether it is allowed. */
    hit(key: string, now = Date.now()) {
      const current = windows.get(key);
      if (!current || current.resetAt <= now) {
        windows.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterMs: 0 };
      }
      current.count += 1;
      const allowed = current.count <= limit;
      return { allowed, retryAfterMs: allowed ? 0 : current.resetAt - now };
    },
    reset(key: string) {
      windows.delete(key);
    },
  };
}
