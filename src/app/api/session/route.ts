import type { NextRequest } from "next/server";

import { clientIp, json } from "@/lib/http";
import { dailyLimit } from "@/lib/config";
import {
  createSession,
  csrfToken,
  issueRequestToken,
  readSession,
  sessionCookie,
} from "@/lib/session";
import { clientScope, dailyKey, hit, peek } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


export async function GET(req: NextRequest) {
  const ip = clientIp(req);
  const limit = hit(`session:${clientScope(ip)}`, 60, 60_000);
  if (!limit.ok) {
    return json(
      { ok: false, error: "Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const existing = readSession(req);
  const session = existing ?? createSession();
  const token = issueRequestToken(session);
  const quota = peek(dailyKey("session", session.sid), dailyLimit(), 24 * 60 * 60_000);

  const response = json({
    ok: true,
    csrfToken: csrfToken(session),
    requestToken: token.token,
    tokenExpiresAt: token.expiresAt,
    remaining: quota.remaining,
    dailyLimit: dailyLimit(),
    expiresAt: new Date(session.exp * 1000).toISOString(),
  });

  const cookie = sessionCookie(session, req);
  response.headers.append("Set-Cookie", cookie);
  return response;
}
