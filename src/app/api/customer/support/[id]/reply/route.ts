import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { supportTicketMessages, supportTickets } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const replySchema = z.object({
  body: z.string().min(2, "Write a message before sending.").max(4000),
  close: z.boolean().default(false),
});

/** Adds a customer reply to an existing ticket. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reply." },
        { status: 422 },
      );
    }

    const [ticket] = await db
      .select()
      .from(supportTickets)
      .where(
        and(
          eq(supportTickets.id, id),
          eq(supportTickets.userId, auth.session.userId),
        ),
      )
      .limit(1);

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found or not yours." },
        { status: 404 },
      );
    }

    const [message] = await db
      .insert(supportTicketMessages)
      .values({
        id: crypto.randomUUID(),
        ticketId: ticket.id,
        authorId: auth.session.userId,
        authorRole: "customer",
        body: parsed.data.body,
      })
      .returning();

    await db
      .update(supportTickets)
      .set({
        status: parsed.data.close ? "closed" : "pending",
        lastReplyAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(supportTickets.id, ticket.id));

    await notify({
      userId: null,
      title: "Support ticket reply",
      body: `${ticket.subject} — new customer reply`,
      type: "info",
      metadata: { ticketId: ticket.id },
    });

    return NextResponse.json({ data: message }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const [ticket] = await db
      .select()
      .from(supportTickets)
      .where(
        and(
          eq(supportTickets.id, id),
          eq(supportTickets.userId, auth.session.userId),
        ),
      )
      .limit(1);

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const messages = await db
      .select()
      .from(supportTicketMessages)
      .where(eq(supportTicketMessages.ticketId, ticket.id))
      .orderBy(asc(supportTicketMessages.createdAt));

    return NextResponse.json({ data: { ...ticket, messages } });
  } catch (error) {
    return serverError(error);
  }
}
