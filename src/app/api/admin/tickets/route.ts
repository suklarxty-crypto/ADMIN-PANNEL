import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { supportTickets, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("support");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(supportTickets.subject, `%${search}%`),
        ilike(user.email, `%${search}%`),
      ),
    );
  }
  if (status && status !== "all") conditions.push(eq(supportTickets.status, status));

  const rows = await db
    .select({
      id: supportTickets.id,
      userId: supportTickets.userId,
      userEmail: user.email,
      subject: supportTickets.subject,
      message: supportTickets.message,
      priority: supportTickets.priority,
      status: supportTickets.status,
      reply: supportTickets.reply,
      createdAt: supportTickets.createdAt,
    })
    .from(supportTickets)
    .innerJoin(user, eq(user.id, supportTickets.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(supportTickets.createdAt))
    .limit(200);

  return NextResponse.json({ data: rows });
}

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
  reply: z.string().max(4000).optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireModuleApi("support");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid ticket update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [updated] = await db
      .update(supportTickets)
      .set({
        status: parsed.data.status,
        reply: parsed.data.reply ?? null,
        updatedAt: new Date(),
      })
      .where(eq(supportTickets.id, parsed.data.id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
