import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { supportTicketMessages, supportTickets } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const rows = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, auth.session.userId))
    .orderBy(desc(supportTickets.createdAt));

  const messages = rows.length
    ? await db
        .select()
        .from(supportTicketMessages)
        .where(
          inArray(
            supportTicketMessages.ticketId,
            rows.map((row) => row.id),
          ),
        )
        .orderBy(desc(supportTicketMessages.createdAt))
    : [];

  const byTicket = new Map<string, typeof messages>();
  for (const message of messages) {
    const list = byTicket.get(message.ticketId) ?? [];
    list.push(message);
    byTicket.set(message.ticketId, list);
  }

  return NextResponse.json({
    data: rows.map((row) => ({ ...row, messages: byTicket.get(row.id) ?? [] })),
  });
}

const createSchema = z.object({
  subject: z.string().min(4).max(160),
  message: z.string().min(10).max(4000),
  category: z
    .enum(["general", "billing", "technical", "account", "abuse", "other"])
    .default("general"),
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
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: "open",
      })
      .returning();

    await db.insert(supportTicketMessages).values({
      id: crypto.randomUUID(),
      ticketId: created.id,
      authorId: auth.session.userId,
      authorRole: "customer",
      body: parsed.data.message,
    });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "support.ticket.create",
      entity: "support_tickets",
      entityId: created.id,
    });

    await notify({
      userId: null,
      title: "New support ticket",
      body: `${created.subject} (${created.priority})`,
      type: "info",
      metadata: { ticketId: created.id },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
