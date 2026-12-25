import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "aft_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const REQUEST_TOKEN_TTL = 120;

export type SessionRecord = {
  sid: string;
  iat: number;
  exp: number;
};

type RequestTokenPayload = {
  sid: string;
  nonce: string;
  exp: number;
};

function sessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 24) return configured;

  const apiKey = process.env.VEHICLE_API_KEY ?? "";
  if (apiKey) return createHmac("sha256", "aft-session-v1").update(apiKey).digest("hex");
  return "aft-local-development-session-secret-change-me";
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function decodePayload<T>(token: string): T | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  if (!safeEqual(sign(encoded), signature)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function readSession(req: NextRequest): SessionRecord | null {
  const raw = req.cookies.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const payload = decodePayload<SessionRecord>(raw);
  if (!payload || typeof payload.sid !== "string" || typeof payload.exp !== "number") {
    return null;
  }
  if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
  return payload;
}

export function createSession(): SessionRecord {
  const now = Math.floor(Date.now() / 1000);
  return {
    sid: base64url(randomBytes(18)),
    iat: now,
    exp: now + SESSION_MAX_AGE,
  };
}

export function encodeSession(session: SessionRecord): string {
  const payload = base64url(JSON.stringify(session));
  return `${payload}.${sign(payload)}`;
}

export function sessionCookie(session: SessionRecord, request: NextRequest): string {
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const secure = forwardedProto === "https" || request.nextUrl.protocol === "https:";
  return [
    `${SESSION_COOKIE}=${encodeSession(session)}`,
    "Path=/",
    `Max-Age=${SESSION_MAX_AGE}`,
    "HttpOnly",
    "SameSite=Lax",
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

export function csrfToken(session: SessionRecord): string {
  return createHmac("sha256", sessionSecret())
    .update(`csrf:${session.sid}`)
    .digest("base64url");
}

export function verifyCsrf(session: SessionRecord, candidate: string | null): boolean {
  if (!candidate) return false;
  return safeEqual(csrfToken(session), candidate);
}

export function issueRequestToken(session: SessionRecord): { token: string; expiresAt: number } {
  const now = Math.floor(Date.now() / 1000);
  const payload: RequestTokenPayload = {
    sid: session.sid,
    nonce: base64url(randomBytes(16)),
    exp: now + REQUEST_TOKEN_TTL,
  };
  const encoded = base64url(JSON.stringify(payload));
  return {
    token: `${encoded}.${sign(`request:${encoded}`)}`,
    expiresAt: payload.exp,
  };
}

export function verifyRequestToken(
  session: SessionRecord,
  token: string | null,
): { nonce: string } | null {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  if (!safeEqual(sign(`request:${encoded}`), signature)) return null;
  let payload: RequestTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as RequestTokenPayload;
  } catch {
    return null;
  }
  if (payload.sid !== session.sid) return null;
  if (typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000)) return null;
  if (typeof payload.nonce !== "string" || payload.nonce.length < 12) return null;
  return { nonce: payload.nonce };
}
