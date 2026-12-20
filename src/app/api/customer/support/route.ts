import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { supportTickets } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const rows = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, auth.session.userId))
    .orderBy(desc(supportTickets.createdAt));

  return NextResponse.json({ data: rows });
}

const createSchema = z.object({
  subject: z.string().min(4).max(160),
  message: z.string().min(10).max(4000),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid support request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const [created] = await db
      .insert(supportTickets)
      .values({
        id: crypto.randomUUID(),
        userId: auth.session.userId,
        subject: parsed.data.subject,
        message: parsed.data.message,
        priority: parsed.data.priority,
        status: "open",
      })
      .returning();

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "support.ticket.create",
      entity: "support_tickets",
      entityId: created.id,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export { and };
