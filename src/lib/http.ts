import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex",
};

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    "0.0.0.0"
  );
}

export function requestOriginAllowed(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    const site = req.headers.get("sec-fetch-site");
    return site === null || site === "same-origin" || site === "same-site" || site === "none";
  }
  if (origin === "null") return false;
  try {
    const parsed = new URL(origin);
    const requestHost = req.headers.get("host")?.split(":")[0];
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().split(":")[0];
    if (requestHost && parsed.hostname === requestHost) return true;
    if (forwardedHost && parsed.hostname === forwardedHost) return true;
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite === "same-origin") return true;

    const configured = (process.env.ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (configured.includes("*")) return true;
    return configured.some((allowed) => {
      try {
        return new URL(allowed).hostname === parsed.hostname;
      } catch {
        return allowed === parsed.hostname;
      }
    });
  } catch {
    return false;
  }
}

export function json(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): NextResponse {
  return NextResponse.json(body, {
    status: init.status ?? 200,
    headers: { ...NO_STORE, ...(init.headers ?? {}) },
  });
}

export function requestId(): string {
  return crypto.randomUUID();
}

export function rateHeaders(result: {
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
}): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(Math.max(0, result.remaining)),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (result.retryAfter) headers["Retry-After"] = String(result.retryAfter);
  return headers;
}
