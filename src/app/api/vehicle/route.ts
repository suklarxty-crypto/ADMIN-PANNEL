import type { NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { dailyLimit } from "@/lib/config";
import {
  clientIp,
  json,
  rateHeaders,
  requestId,
  requestOriginAllowed,
} from "@/lib/http";
import {
  clientScope,
  consumeNonce,
  dailyKey,
  enterConcurrent,
  exitConcurrent,
  hit,
  isBlocked,
  minuteKey,
  recordAbuse,
} from "@/lib/rate-limit";
import {
  readSession,
  verifyCsrf,
  verifyRequestToken,
} from "@/lib/session";
import {
  lookupVehicle,
  normaliseRegistration,
  VehicleLookupError,
} from "@/lib/vehicle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const rid = requestId();
  const headers = { "X-Request-Id": rid };

  if (!requestOriginAllowed(req)) {
    return json(
      { ok: false, error: "This request could not be verified.", code: "origin_rejected" },
      { status: 403, headers },
    );
  }

  const accountSession = await auth.api.getSession({ headers: req.headers });
  if (!accountSession) {
    return json(
      { ok: false, error: "Sign in to check a vehicle.", code: "auth_required" },
      { status: 401, headers },
    );
  }

  const session = readSession(req);
  if (!session) {
    return json(
      {
        ok: false,
        error: "Your secure session has expired. Refresh the page and try again.",
        code: "session_required",
      },
      { status: 401, headers },
    );
  }

  if (!verifyCsrf(session, req.headers.get("x-aft-csrf"))) {
    return json(
      { ok: false, error: "This request could not be verified.", code: "csrf_failed" },
      { status: 403, headers },
    );
  }

  const requestToken = verifyRequestToken(session, req.headers.get("x-aft-token"));
  if (!requestToken) {
    return json(
      {
        ok: false,
        error: "Your lookup token expired. Please try again.",
        code: "token_expired",
      },
      { status: 403, headers },
    );
  }

  if (!consumeNonce(requestToken.nonce, Math.floor(Date.now() / 1000) + 180)) {
    return json(
      { ok: false, error: "Duplicate request blocked. Please try again.", code: "replay" },
      { status: 409, headers },
    );
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return json(
      { ok: false, error: "Enter a vehicle registration number to continue.", code: "invalid_body" },
      { status: 400, headers },
    );
  }

  const reg = normaliseRegistration(
    typeof payload === "object" && payload !== null && "reg" in payload
      ? (payload as { reg?: unknown }).reg
      : null,
  );
  if (!reg) {
    return json(
      {
        ok: false,
        error: "Use a valid Indian registration number, for example KA01AB1234.",
        code: "invalid_registration",
      },
      { status: 400, headers },
    );
  }

  const ip = clientIp(req);
  const ipScope = clientScope(ip);

  const blocked = isBlocked(`ip:${ipScope}`) || isBlocked(`sid:${session.sid}`);
  if (blocked.blocked) {
    return json(
      {
        ok: false,
        error: "Too many requests from this connection. Please try again in a few minutes.",
        code: "temporarily_blocked",
      },
      { status: 429, headers: { ...headers, "Retry-After": String(blocked.retryAfter) } },
    );
  }

  const minute = hit(minuteKey("sid", session.sid), 12, 60_000);
  if (!minute.ok) {
    recordAbuse(`sid:${session.sid}`);
    recordAbuse(`ip:${ipScope}`);
    return json(
      {
        ok: false,
        error: "That was quick. Please wait a few seconds before the next lookup.",
        code: "rate_limited",
      },
      { status: 429, headers: { ...headers, ...rateHeaders(minute) } },
    );
  }

  const ipMinute = hit(minuteKey("ip", ipScope), 30, 60_000);
  if (!ipMinute.ok) {
    recordAbuse(`ip:${ipScope}`);
    return json(
      {
        ok: false,
        error: "Too many requests from this network. Please wait a moment.",
        code: "rate_limited",
      },
      { status: 429, headers: { ...headers, ...rateHeaders(ipMinute) } },
    );
  }

  const quota = hit(dailyKey("session", session.sid), dailyLimit(), 24 * 60 * 60_000);
  if (!quota.ok) {
    return json(
      {
        ok: false,
        error: `You have reached today's free limit of ${dailyLimit()} lookups. It resets at midnight UTC.`,
        code: "daily_limit",
        dailyLimit: dailyLimit(),
        remaining: 0,
      },
      { status: 429, headers: { ...headers, ...rateHeaders(quota) } },
    );
  }

  const ipQuota = hit(dailyKey("ip", ipScope), 2500, 24 * 60 * 60_000);
  if (!ipQuota.ok) {
    return json(
      {
        ok: false,
        error: "This network has reached today's fair-use limit. Please try again tomorrow.",
        code: "ip_daily_limit",
      },
      { status: 429, headers: { ...headers, ...rateHeaders(ipQuota) } },
    );
  }

  if (!enterConcurrent(`sid:${session.sid}`, 2)) {
    return json(
      {
        ok: false,
        error: "A lookup is already running. Give it a moment to finish.",
        code: "concurrent_limit",
      },
      { status: 429, headers },
    );
  }

  try {
    const result = await lookupVehicle(reg);
    return json(
      {
        ok: true,
        data: result.record,
        cached: result.cached,
        remaining: quota.remaining,
        dailyLimit: dailyLimit(),
        requestId: rid,
      },
      { headers: { ...headers, ...rateHeaders(quota) } },
    );
  } catch (error) {
    if (error instanceof VehicleLookupError) {
      if (error.status >= 500) {
        console.error(`[vehicle:${rid}] ${error.code}`);
      }
      return json(
        { ok: false, error: error.publicMessage, code: error.code },
        {
          status: error.status,
          headers: {
            ...headers,
            ...(error.retryAfter ? { "Retry-After": String(error.retryAfter) } : {}),
            ...rateHeaders(quota),
          },
        },
      );
    }
    console.error(`[vehicle:${rid}] unhandled_lookup_error`);
    return json(
      {
        ok: false,
        error: "Something went wrong while checking that vehicle. Please try again.",
        code: "internal_error",
      },
      { status: 500, headers: { ...headers, ...rateHeaders(quota) } },
    );
  } finally {
    exitConcurrent(`sid:${session.sid}`);
  }
}

export async function GET() {
  return json(
    { ok: false, error: "Use a POST request to look up a vehicle." },
    { status: 405, headers: { Allow: "POST" } },
  );
}

export async function OPTIONS(req: NextRequest) {
  if (!requestOriginAllowed(req)) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, {
    status: 204,
    headers: {
      Allow: "POST, OPTIONS",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-AFT-Token, X-AFT-CSRF",
    },
  });
}
