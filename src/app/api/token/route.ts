import type { NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import { clientIp, json } from "@/lib/http";
import { dailyLimit } from "@/lib/config";
import { clientScope, dailyKey, hit, peek } from "@/lib/rate-limit";
import {
  createSession,
  csrfToken,
  issueRequestToken,
  readSession,
  sessionCookie,
} from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const accountSession = await auth.api.getSession({ headers: req.headers });
  if (!accountSession) {
    return json(
      { ok: false, error: "Sign in to start a vehicle lookup.", code: "auth_required" },
      { status: 401 },
    );
  }

  const ip = clientIp(req);
  const limit = hit(`token:${clientScope(ip)}`, 40, 60_000);
  if (!limit.ok) {
    return json(
      { ok: false, error: "Too many lookup attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const existing = readSession(req);
  const session = existing ?? createSession();
  const token = issueRequestToken(session);
  const quota = peek(dailyKey("session", session.sid), dailyLimit(), 24 * 60 * 60_000);

  const response = json({
    ok: true,
    token: token.token,
    csrfToken: csrfToken(session),
    expiresAt: token.expiresAt,
    remaining: quota.remaining,
    dailyLimit: dailyLimit(),
  });
  response.headers.append("Set-Cookie", sessionCookie(session, req));
  return response;
}
