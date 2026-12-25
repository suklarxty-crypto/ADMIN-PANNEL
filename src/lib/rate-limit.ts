type WindowRecord = {
  count: number;
  resetAt: number;
};

type AbuseRecord = {
  strikes: number;
  windowStartedAt: number;
  blockedUntil: number;
};

const windows = new Map<string, WindowRecord>();
const usedNonces = new Map<string, number>();
const abuse = new Map<string, AbuseRecord>();
const concurrent = new Map<string, number>();

let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, value] of windows) {
    if (value.resetAt <= now) windows.delete(key);
  }
  for (const [key, value] of usedNonces) {
    if (value <= now) usedNonces.delete(key);
  }
  for (const [key, value] of abuse) {
    if (value.blockedUntil <= now && now - value.windowStartedAt > 15 * 60_000) {
      abuse.delete(key);
    }
  }
}

export type LimitResult = {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter: number;
};

export function hit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  sweep(now);
  const existing = windows.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    windows.set(key, { count: 1, resetAt });
    return {
      ok: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAt,
      retryAfter: 0,
    };
  }

  if (existing.count >= limit) {
    return {
      ok: false,
      limit,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    ok: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfter: 0,
  };
}

export function peek(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const existing = windows.get(key);
  if (!existing || existing.resetAt <= now) {
    return { ok: true, limit, remaining: limit, resetAt: now + windowMs, retryAfter: 0 };
  }
  return {
    ok: existing.count < limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfter: existing.count >= limit ? Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) : 0,
  };
}

export function consumeNonce(nonce: string, expiresAt: number): boolean {
  const now = Date.now();
  sweep(now);
  if (usedNonces.has(nonce)) return false;
  usedNonces.set(nonce, expiresAt * 1000);
  return true;
}

export function isBlocked(key: string): { blocked: boolean; retryAfter: number } {
  const now = Date.now();
  const record = abuse.get(key);
  if (!record) return { blocked: false, retryAfter: 0 };
  if (record.blockedUntil > now) {
    return { blocked: true, retryAfter: Math.ceil((record.blockedUntil - now) / 1000) };
  }
  return { blocked: false, retryAfter: 0 };
}

export function recordAbuse(key: string): void {
  const now = Date.now();
  const existing = abuse.get(key);
  if (!existing || now - existing.windowStartedAt > 10 * 60_000) {
    abuse.set(key, { strikes: 1, windowStartedAt: now, blockedUntil: 0 });
    return;
  }
  existing.strikes += 1;
  if (existing.strikes >= 12) {
    existing.blockedUntil = now + 10 * 60_000;
    existing.strikes = 0;
    existing.windowStartedAt = now;
  }
}

export function enterConcurrent(key: string, max: number): boolean {
  const current = concurrent.get(key) ?? 0;
  if (current >= max) return false;
  concurrent.set(key, current + 1);
  return true;
}

export function exitConcurrent(key: string): void {
  const current = concurrent.get(key) ?? 0;
  if (current <= 1) concurrent.delete(key);
  else concurrent.set(key, current - 1);
}

export function dailyKey(scope: string, id: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return `day:${scope}:${id}:${day}`;
}

export function minuteKey(scope: string, id: string): string {
  const minute = Math.floor(Date.now() / 60_000);
  return `min:${scope}:${id}:${minute}`;
}

export function clientScope(ip: string): string {
  let hash = 2166136261;
  for (let i = 0; i < ip.length; i += 1) {
    hash ^= ip.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
