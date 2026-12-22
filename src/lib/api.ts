import { NextResponse } from "next/server";
import { getSessionInfo, type SessionInfo } from "./session";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data as object, init);
}

export function fail(
  message: string,
  status = 400,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function serverError(error: unknown, fallback = "Unexpected error") {
  const message =
    error instanceof Error ? error.message : "Unexpected server error";
  console.error("[api]", error);
  return NextResponse.json(
    { error: message || fallback },
    { status: 500 },
  );
}

/** Guards admin-only API routes. Returns the session or a ready response. */
export async function requireAdminApi(): Promise<
  { session: SessionInfo; response?: never } | { session?: never; response: NextResponse }
> {
  const session = await getSessionInfo();
  if (!session) {
    return { response: fail("Authentication required.", 401) };
  }
  if (!session.isAdmin) {
    return { response: fail("Administrator access required.", 403) };
  }
  return { session };
}

/**
 * Guards a specific admin module. The owner always passes; other admins only
 * reach the modules the owner granted them.
 */
export async function requireModuleApi(
  moduleKey: string,
): Promise<
  { session: SessionInfo; response?: never } | { session?: never; response: NextResponse }
> {
  const auth = await requireAdminApi();
  if (auth.response) return auth;
  if (!auth.session.isOwner && !auth.session.modules.includes(moduleKey)) {
    return {
      response: fail(
        "You do not have access to this module.",
        403,
      ),
    };
  }
  return auth;
}

export async function requireUserApi(): Promise<
  { session: SessionInfo; response?: never } | { session?: never; response: NextResponse }
> {
  const session = await getSessionInfo();
  if (!session) {
    return { response: fail("Authentication required.", 401) };
  }
  return { session };
}

export function toCsv(rows: Record<string, unknown>[], columns?: string[]) {
  if (rows.length === 0) return "";
  const keys = columns ?? Object.keys(rows[0]);
  const escape = (value: unknown) => {
    if (value === null || value === undefined) return "";
    const text = value instanceof Date ? value.toISOString() : String(value);
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const header = keys.join(",");
  const body = rows.map((row) => keys.map((key) => escape(row[key])).join(","));
  return [header, ...body].join("\n");
}
