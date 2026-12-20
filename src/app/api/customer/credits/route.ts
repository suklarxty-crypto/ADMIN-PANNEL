import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { creditBalances, creditTransactions } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const [balance] = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, auth.session.userId))
    .limit(1);

  const transactions = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, auth.session.userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(100);

  return NextResponse.json({
    data: {
      balance: balance?.balance ?? 0,
      lifetimeGranted: balance?.lifetimeGranted ?? 0,
      lifetimeConsumed: balance?.lifetimeConsumed ?? 0,
      transactions,
    },
  });
}
