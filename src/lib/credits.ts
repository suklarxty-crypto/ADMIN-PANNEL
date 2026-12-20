import { and, eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import { creditBalances, creditTransactions } from "./schema";

export type CreditResult =
  | { ok: true; balance: number }
  | { ok: false; reason: "insufficient_credits" | "not_found" };

/**
 * Atomically deducts credits. The UPDATE is guarded by `balance >= amount`
 * so concurrent requests can never take the balance negative.
 */
export async function deductCredits(
  userId: string,
  amount: number,
  context: {
    apiId?: string | null;
    orderId?: string | null;
    reason?: string;
  } = {},
): Promise<CreditResult> {
  if (amount <= 0) {
    const existing = await db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    return { ok: true, balance: existing?.balance ?? 0 };
  }

  const updated = await db.execute<{ balance: number }>(sql`
    update credit_balances
       set balance = balance - ${amount},
           lifetime_consumed = lifetime_consumed + ${amount},
           updated_at = now()
     where user_id = ${userId}
       and balance >= ${amount}
    returning balance
  `);

  const rows = (updated as unknown as { rows?: { balance: number }[] }).rows ?? [];
  const balance = rows[0]?.balance;

  if (balance === undefined) {
    const existing = await db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    if (!existing) return { ok: false, reason: "not_found" };
    return { ok: false, reason: "insufficient_credits" };
  }

  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    amount: -amount,
    balanceAfter: balance,
    type: "usage",
    reason: context.reason ?? "API request consumption",
    apiId: context.apiId ?? null,
    orderId: context.orderId ?? null,
  });

  return { ok: true, balance };
}

/** Grants credits and writes the matching ledger entry. */
export async function grantCredits(
  userId: string,
  amount: number,
  context: {
    type?: string;
    reason: string;
    apiId?: string | null;
    orderId?: string | null;
    actorId?: string | null;
    expiresAt?: Date | null;
  },
): Promise<CreditResult> {
  const updated = await db.execute<{ balance: number }>(sql`
    insert into credit_balances (user_id, balance, lifetime_granted, lifetime_consumed, updated_at)
    values (${userId}, ${amount}, ${amount}, 0, now())
    on conflict (user_id) do update
      set balance = credit_balances.balance + ${amount},
          lifetime_granted = credit_balances.lifetime_granted + ${amount},
          updated_at = now()
    returning balance
  `);

  const rows = (updated as unknown as { rows?: { balance: number }[] }).rows ?? [];
  const balance = rows[0]?.balance ?? 0;

  await db.insert(creditTransactions).values({
    id: crypto.randomUUID(),
    userId,
    amount,
    balanceAfter: balance,
    type: context.type ?? "adjustment",
    reason: context.reason,
    apiId: context.apiId ?? null,
    orderId: context.orderId ?? null,
    actorId: context.actorId ?? null,
    expiresAt: context.expiresAt ?? null,
  });

  return { ok: true, balance };
}

export async function getBalance(userId: string): Promise<number> {
  const row = await db.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });
  return row?.balance ?? 0;
}

export async function listCreditTransactions(userId: string, limit = 50) {
  return db.query.creditTransactions.findMany({
    where: eq(creditTransactions.userId, userId),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
    limit,
  });
}

export { and };
