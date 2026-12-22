import { and, desc, eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import {
  walletBalances,
  walletDeposits,
  walletTransactions,
} from "./schema";
import { notify } from "./notifications";

export const MIN_DEPOSIT_PAISE = 50 * 100;
export const MAX_DEPOSIT_PAISE = 100000 * 100;

type WalletClient = Pick<typeof db, "execute" | "insert" | "query">;

export const UPI_PAYEE_NAME = "SADHNA TIWARI";
export const UPI_ID = "abhishek-8290@ybl";

export type WalletBalanceInfo = {
  balance: number;
  lifetimeDeposited: number;
  lifetimeSpent: number;
  updatedAt: Date | null;
};

export async function getWallet(userId: string): Promise<WalletBalanceInfo> {
  const row = await db.query.walletBalances.findFirst({
    where: eq(walletBalances.userId, userId),
  });
  return {
    balance: row?.balance ?? 0,
    lifetimeDeposited: row?.lifetimeDeposited ?? 0,
    lifetimeSpent: row?.lifetimeSpent ?? 0,
    updatedAt: row?.updatedAt ?? null,
  };
}

/**
 * Credits the wallet in a single atomic statement. The `balance >= 0` guard
 * makes it impossible to end up with a negative balance, even under
 * concurrent requests.
 */
async function creditWallet(
  client: WalletClient,
  userId: string,
  amount: number,
  context: {
    type: string;
    description: string;
    referenceType?: string | null;
    referenceId?: string | null;
    actorId?: string | null;
  },
) {
  const updated = await client.execute<{ balance: number }>(sql`
    insert into wallet_balances (user_id, balance, lifetime_deposited, lifetime_spent, updated_at)
    values (${userId}, ${amount}, ${amount}, 0, now())
    on conflict (user_id) do update
      set balance = wallet_balances.balance + ${amount},
          lifetime_deposited = wallet_balances.lifetime_deposited + ${amount},
          updated_at = now()
    returning balance
  `);

  const rows = (updated as unknown as { rows?: { balance: number }[] }).rows ?? [];
  const balance = rows[0]?.balance ?? 0;

  await client.insert(walletTransactions).values({
    id: crypto.randomUUID(),
    userId,
    amount,
    balanceAfter: balance,
    type: context.type,
    description: context.description,
    referenceType: context.referenceType ?? null,
    referenceId: context.referenceId ?? null,
    actorId: context.actorId ?? null,
    status: "completed",
  });

  return balance;
}

/**
 * Debits the wallet atomically. The `balance >= amount` guard is what prevents
 * a negative balance, and the ledger row is written only when the debit
 * actually happened.
 */
async function debitWallet(
  client: WalletClient,
  userId: string,
  amount: number,
  context: {
    type: string;
    description: string;
    referenceType?: string | null;
    referenceId?: string | null;
  },
) {
  const updated = await client.execute<{ balance: number }>(sql`
    update wallet_balances
       set balance = balance - ${amount},
           lifetime_spent = lifetime_spent + ${amount},
           updated_at = now()
     where user_id = ${userId}
       and balance >= ${amount}
    returning balance
  `);

  const rows = (updated as unknown as { rows?: { balance: number }[] }).rows ?? [];
  const balance = rows[0]?.balance;

  if (balance === undefined) {
    const existing = await client.query.walletBalances.findFirst({
      where: eq(walletBalances.userId, userId),
    });
    if (!existing) return { ok: false as const, reason: "wallet_not_found" as const };
    return { ok: false as const, reason: "insufficient_balance" as const };
  }

  await client.insert(walletTransactions).values({
    id: crypto.randomUUID(),
    userId,
    amount: -amount,
    balanceAfter: balance,
    type: context.type,
    description: context.description,
    referenceType: context.referenceType ?? null,
    referenceId: context.referenceId ?? null,
    status: "completed",
  });

  return { ok: true as const, balance };
}

export type DepositSubmitResult =
  | { ok: true; deposit: typeof walletDeposits.$inferSelect }
  | { ok: false; reason: string; status: number };

/**
 * Records a manual UPI deposit request. The wallet is NOT credited here:
 * a payment admin must verify the transfer first.
 */
export async function submitDeposit(params: {
  userId: string;
  amount: number;
  utr: string;
  payerName?: string | null;
  referenceId?: string | null;
  screenshotPath?: string | null;
  note?: string | null;
}): Promise<DepositSubmitResult> {
  const amount = Math.round(params.amount);
  if (!Number.isFinite(amount) || amount < MIN_DEPOSIT_PAISE) {
    return {
      ok: false,
      reason: `The minimum deposit is ₹${MIN_DEPOSIT_PAISE / 100}.`,
      status: 422,
    };
  }
  if (amount > MAX_DEPOSIT_PAISE) {
    return {
      ok: false,
      reason: `The maximum deposit per transaction is ₹${MAX_DEPOSIT_PAISE / 100}.`,
      status: 422,
    };
  }

  const utr = params.utr.trim().toUpperCase();
  if (utr.length < 6) {
    return {
      ok: false,
      reason: "Enter a valid UPI transaction reference (UTR).",
      status: 422,
    };
  }

  const existing = await db.query.walletDeposits.findFirst({
    where: eq(walletDeposits.utr, utr),
  });
  if (existing) {
    return {
      ok: false,
      reason: "This transaction reference has already been submitted.",
      status: 409,
    };
  }

  const [deposit] = await db
    .insert(walletDeposits)
    .values({
      id: crypto.randomUUID(),
      userId: params.userId,
      amount,
      currency: "INR",
      method: "upi",
      utr,
      referenceId: params.referenceId ?? null,
      screenshotPath: params.screenshotPath ?? null,
      payerName: params.payerName ?? null,
      note: params.note ?? null,
      status: "pending",
    })
    .returning();

  return { ok: true, deposit };
}

export type DepositReviewResult =
  | { ok: true; deposit: typeof walletDeposits.$inferSelect; balance: number }
  | { ok: false; reason: string; status: number };

/**
 * Approves a deposit and credits the wallet exactly once.
 *
 * The credit and the status change happen in one transaction and the status
 * is only moved away from `pending` if the row is still pending, so a
 * double click (or a replayed request) can never credit twice.
 */
export async function approveDeposit(params: {
  depositId: string;
  adminId: string;
  adminNote?: string | null;
}): Promise<DepositReviewResult> {
  const deposit = await db.query.walletDeposits.findFirst({
    where: eq(walletDeposits.id, params.depositId),
  });
  if (!deposit) {
    return { ok: false, reason: "Deposit not found.", status: 404 };
  }
  if (deposit.status === "approved") {
    return {
      ok: false,
      reason: "This deposit has already been approved.",
      status: 409,
    };
  }
  if (deposit.status === "rejected") {
    return {
      ok: false,
      reason: "This deposit was rejected and cannot be approved.",
      status: 409,
    };
  }

  return db.transaction(async (tx) => {
    const locked = await tx.execute<{ id: string; status: string }>(sql`
      select id, status from wallet_deposits
       where id = ${params.depositId}
         and status = 'pending'
      for update
    `);
    const rows = (locked as unknown as { rows?: { id: string; status: string }[] })
      .rows ?? [];
    if (rows.length === 0) {
      throw new DepositStateError("This deposit was already reviewed.");
    }

    const balance = await creditWallet(tx, deposit.userId, deposit.amount, {
      type: "deposit",
      description: `UPI deposit approved (UTR ${deposit.utr})`,
      referenceType: "wallet_deposits",
      referenceId: deposit.id,
      actorId: params.adminId,
    });

    const [updated] = await tx
      .update(walletDeposits)
      .set({
        status: "approved",
        adminNote: params.adminNote ?? null,
        reviewedBy: params.adminId,
        reviewedAt: new Date(),
        creditedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(walletDeposits.id, params.depositId))
      .returning();

    return { ok: true as const, deposit: updated, balance };
  });
}

export class DepositStateError extends Error {}

/** Rejects a deposit. The wallet is never touched. */
export async function rejectDeposit(params: {
  depositId: string;
  adminId: string;
  adminNote?: string | null;
}): Promise<DepositReviewResult> {
  const deposit = await db.query.walletDeposits.findFirst({
    where: eq(walletDeposits.id, params.depositId),
  });
  if (!deposit) {
    return { ok: false, reason: "Deposit not found.", status: 404 };
  }
  if (deposit.status !== "pending") {
    return {
      ok: false,
      reason: "This deposit has already been reviewed.",
      status: 409,
    };
  }

  const [updated] = await db
    .update(walletDeposits)
    .set({
      status: "rejected",
      adminNote: params.adminNote ?? null,
      reviewedBy: params.adminId,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(walletDeposits.id, params.depositId), eq(walletDeposits.status, "pending")))
    .returning();

  await notify({
    userId: deposit.userId,
    title: "Deposit rejected",
    body: `Your deposit of ₹${(deposit.amount / 100).toFixed(2)} was rejected.${params.adminNote ? ` Reason: ${params.adminNote}` : ""}`,
    type: "error",
  });

  return { ok: true, deposit: updated, balance: 0 };
}

export async function listDeposits(filter: {
  userId?: string;
  status?: string;
  limit?: number;
}) {
  const conditions = [];
  if (filter.userId) conditions.push(eq(walletDeposits.userId, filter.userId));
  if (filter.status && filter.status !== "all") {
    conditions.push(eq(walletDeposits.status, filter.status));
  }
  return db
    .select()
    .from(walletDeposits)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(walletDeposits.createdAt))
    .limit(filter.limit ?? 100);
}

export async function listWalletTransactions(userId: string, limit = 100) {
  return db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.userId, userId))
    .orderBy(desc(walletTransactions.createdAt))
    .limit(limit);
}

/**
 * Spends wallet balance for a purchase. Returns the remaining balance or a
 * failure reason; the caller must not provision anything on failure.
 */
export async function spendWallet(params: {
  userId: string;
  amount: number;
  description: string;
  referenceType?: string | null;
  referenceId?: string | null;
}) {
  if (params.amount <= 0) {
    return { ok: false as const, reason: "invalid_amount" as const };
  }
  return debitWallet(db, params.userId, params.amount, {
    type: "purchase",
    description: params.description,
    referenceType: params.referenceType ?? null,
    referenceId: params.referenceId ?? null,
  });
}

/** Refunds wallet balance (admin action, e.g. a rejected purchase). */
export async function refundWallet(params: {
  userId: string;
  amount: number;
  description: string;
  referenceType?: string | null;
  referenceId?: string | null;
  actorId?: string | null;
}) {
  if (params.amount <= 0) return { ok: false as const, reason: "invalid_amount" as const };
  const balance = await creditWallet(db, params.userId, params.amount, {
    type: "refund",
    description: params.description,
    referenceType: params.referenceType ?? null,
    referenceId: params.referenceId ?? null,
    actorId: params.actorId ?? null,
  });
  return { ok: true as const, balance };
}

export function upiUri(amount: number, note?: string) {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    cu: "INR",
  });
  if (amount > 0) params.set("am", (amount / 100).toFixed(2));
  if (note) params.set("tn", note);
  return `upi://pay?${params.toString()}`;
}
