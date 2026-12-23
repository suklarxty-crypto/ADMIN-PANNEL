import { NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { creditTransactions, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { grantCredits } from "@/lib/credits";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("credits");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim();
  const userId = url.searchParams.get("userId");
  const type = url.searchParams.get("type");

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(creditTransactions.reason, `%${search}%`),
        ilike(user.email, `%${search}%`),
      ),
    );
  }
  if (userId && userId !== "all") conditions.push(eq(creditTransactions.userId, userId));
  if (type && type !== "all") conditions.push(eq(creditTransactions.type, type));

  const rows = await db
    .select({
      id: creditTransactions.id,
      userId: creditTransactions.userId,
      userEmail: user.email,
      amount: creditTransactions.amount,
      balanceAfter: creditTransactions.balanceAfter,
      type: creditTransactions.type,
      reason: creditTransactions.reason,
      createdAt: creditTransactions.createdAt,
    })
    .from(creditTransactions)
    .innerJoin(user, eq(user.id, creditTransactions.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(creditTransactions.createdAt))
    .limit(500);

  const balances = await db.execute<{
    user_id: string;
    email: string;
    balance: number;
  }>(sql`
    select cb.user_id, u.email, cb.balance
      from credit_balances cb
      join "user" u on u.id = cb.user_id
     order by cb.balance asc
     limit 500
  `);

  return NextResponse.json({
    data: rows,
    balances: (balances as unknown as { rows: typeof balances.rows }).rows,
  });
}

const adjustSchema = z.object({
  userId: z.string().min(1),
  amount: z.number().int().refine((value) => value !== 0, "Amount cannot be zero"),
  reason: z.string().min(3, "A reason is required").max(500),
});

export async function POST(request: Request) {
  const auth = await requireModuleApi("credits");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid credit adjustment.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const customer = await db.query.user.findFirst({
      where: eq(user.id, parsed.data.userId),
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    const result = await grantCredits(parsed.data.userId, parsed.data.amount, {
      type: parsed.data.amount > 0 ? "grant" : "deduction",
      reason: parsed.data.reason,
      actorId: auth.session.userId,
    });

    await notify({
      userId: parsed.data.userId,
      title:
        parsed.data.amount > 0 ? "Credits added" : "Credits deducted",
      body: `${parsed.data.amount > 0 ? "+" : ""}${parsed.data.amount} credits — ${parsed.data.reason}`,
      type: parsed.data.amount > 0 ? "success" : "warning",
    });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "credits.adjust",
      entity: "credit_transactions",
      entityId: parsed.data.userId,
      metadata: { amount: parsed.data.amount, reason: parsed.data.reason },
      severity: "warning",
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    return serverError(error);
  }
}
