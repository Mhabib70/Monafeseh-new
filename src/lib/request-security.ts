export type RequestSecurityContext = {
  method: string;
  path: string;
  requestOrigin: string;
  origin: string | null;
  fetchSite: string | null;
};

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const csrfExemptPaths = new Set(["/api/payment/callback"]);

export function isCrossSiteRequest(context: RequestSecurityContext): boolean {
  if (!unsafeMethods.has(context.method.toUpperCase())) return false;
  const path = context.path.length > 1 ? context.path.replace(/\/+$/, "") : context.path;
  if (csrfExemptPaths.has(path)) return false;

  if (context.origin) {
    try {
      if (new URL(context.origin).origin !== context.requestOrigin) return true;
    } catch {
      return true;
    }
  }

  return Boolean(
    context.fetchSite &&
      context.fetchSite !== "same-origin" &&
      context.fetchSite !== "none",
  );
}

type RateLimitBucket = { count: number; resetAt: number };

const buckets = new Map<string, RateLimitBucket>();

export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
) {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: limit > 0,
      limit,
      remaining: Math.max(0, limit - 1),
      retryAfter: limit > 0 ? 0 : Math.ceil(windowMs / 1000),
      resetAt,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= limit;
  return {
    allowed,
    limit,
    remaining: allowed ? Math.max(0, limit - existing.count) : 0,
    retryAfter: allowed ? 0 : Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    resetAt: existing.resetAt,
  };
}
