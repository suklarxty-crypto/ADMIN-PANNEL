import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { notifications } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("notifications");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const type = url.searchParams.get("type");
  const unread = url.searchParams.get("unread");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(notifications.title, `%${search}%`),
        ilike(notifications.body, `%${search}%`),
      ),
    );
  }
  if (type && type !== "all") conditions.push(eq(notifications.type, type));
  if (unread === "true") conditions.push(eq(notifications.read, false));

  const rows = await db
    .select()
    .from(notifications)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(notifications.createdAt))
    .limit(200);

  const [unreadCount] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(notifications)
    .where(eq(notifications.read, false));

  return NextResponse.json({ data: rows, unread: unreadCount?.value ?? 0 });
}

export async function POST(request: Request) {
  const auth = await requireModuleApi("notifications");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = z
      .object({
        userId: z.string().nullable().optional(),
        title: z.string().min(2).max(160),
        body: z.string().min(2).max(1000),
        type: z.enum(["info", "success", "warning", "error"]).default("info"),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notification.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [created] = await db
      .insert(notifications)
      .values({
        id: crypto.randomUUID(),
        userId: parsed.data.userId ?? null,
        title: parsed.data.title,
        body: parsed.data.body,
        type: parsed.data.type,
      })
      .returning();

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("notifications");
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = z
    .object({
      id: z.string().optional(),
      read: z.boolean().optional(),
      all: z.boolean().optional(),
    })
    .safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 422 });
  }

  if (parsed.data.all) {
    await db.update(notifications).set({ read: true });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.id) {
    await db
      .update(notifications)
      .set({ read: parsed.data.read ?? true })
      .where(eq(notifications.id, parsed.data.id));
  }

  return NextResponse.json({ ok: true });
}
