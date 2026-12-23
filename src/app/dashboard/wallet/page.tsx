import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/session";
import {
  walletDeposits,
  walletTransactions,
} from "@/lib/schema";
import { getWallet, MAX_DEPOSIT_PAISE, MIN_DEPOSIT_PAISE, UPI_ID, UPI_PAYEE_NAME } from "@/lib/wallet";
import { PageHeader } from "@/components/shared";
import { WalletPanel } from "@/components/customer/wallet-panel";

export const metadata: Metadata = { title: "Wallet" };
export const dynamic = "force-dynamic";

export default async function WalletPage() {
  const session = await requireCustomer();
  const userId = session.userId;

  const [wallet, deposits, transactions] = await Promise.all([
    getWallet(userId),
    db
      .select()
      .from(walletDeposits)
      .where(eq(walletDeposits.userId, userId))
      .orderBy(desc(walletDeposits.createdAt))
      .limit(50),
    db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.userId, userId))
      .orderBy(desc(walletTransactions.createdAt))
      .limit(50),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wallet"
        description="Top up with UPI, track deposit approvals and pay for APIs from your balance."
        actions={
          <Link
            href="/dashboard/marketplace"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            Browse APIs
          </Link>
        }
      />

      <WalletPanel
        wallet={{
          balance: wallet.balance,
          lifetimeDeposited: wallet.lifetimeDeposited,
          lifetimeSpent: wallet.lifetimeSpent,
        }}
        deposits={deposits.map((deposit) => ({
          id: deposit.id,
          amount: deposit.amount,
          currency: deposit.currency,
          utr: deposit.utr,
          payerName: deposit.payerName,
          note: deposit.note,
          status: deposit.status,
          adminNote: deposit.adminNote,
          createdAt: deposit.createdAt.toISOString(),
          creditedAt: deposit.creditedAt?.toISOString() ?? null,
        }))}
        transactions={transactions.map((tx) => ({
          id: tx.id,
          type: tx.type,
          amount: tx.amount,
          balanceAfter: tx.balanceAfter,
          description: tx.description,
          createdAt: tx.createdAt.toISOString(),
        }))}
        upi={{
          payeeName: UPI_PAYEE_NAME,
          upiId: UPI_ID,
          minAmount: MIN_DEPOSIT_PAISE,
          maxAmount: MAX_DEPOSIT_PAISE,
        }}
      />
    </div>
  );
}
