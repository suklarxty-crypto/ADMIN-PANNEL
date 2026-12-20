import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { notifications, user } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, auth.session.userId))
    .orderBy(desc(notifications.createdAt))
    .limit(100);

  return NextResponse.json({ data: rows });
}

const schema = z.object({
  id: z.string().optional(),
  read: z.boolean().optional(),
  all: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 422 });
    }

    if (parsed.data.all) {
      await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, auth.session.userId));
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.id) {
      await db
        .update(notifications)
        .set({ read: parsed.data.read ?? true })
        .where(
          and(
            eq(notifications.id, parsed.data.id),
            eq(notifications.userId, auth.session.userId),
          ),
        );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError(error);
  }
}

export { user };
