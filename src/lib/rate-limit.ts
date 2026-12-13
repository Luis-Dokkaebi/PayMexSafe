/** Limitador simple por ventana fija en memoria (por instancia). En producción: Upstash/Redis o Supabase. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  buckets.set(key, { count: b.count + 1, resetAt: b.resetAt });
  return true;
}
