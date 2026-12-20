import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { creditBalances, creditTransactions } from "@/lib/schema";
import { getSessionInfo } from "@/lib/session";
import { PageHeader, StatCard } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { formatDateTime, formatNumber } from "@/lib/utils";
import { Coins, ArrowDownCircle, ArrowUpCircle } from "lucide-react";

export const metadata: Metadata = { title: "Credits" };
export const dynamic = "force-dynamic";

export default async function CustomerCreditsPage() {
  const session = await getSessionInfo();
  if (!session) return null;

  const [balance] = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, session.userId))
    .limit(1);

  const transactions = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, session.userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(100);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Credits"
        description="Credits are consumed per gateway call. Grants and consumption are both recorded here."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Current balance"
          value={formatNumber(balance?.balance ?? 0)}
          icon={<Coins className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Lifetime granted"
          value={formatNumber(balance?.lifetimeGranted ?? 0)}
          icon={<ArrowUpCircle className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Lifetime consumed"
          value={formatNumber(balance?.lifetimeConsumed ?? 0)}
          icon={<ArrowDownCircle className="h-5 w-5" />}
          tone="info"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <EmptyState
              title="No credit activity"
              description="Purchasing a plan grants credits that appear here."
              className="border-none bg-transparent"
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {transactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs">{tx.reason}</p>
                    <p className="mt-0.5 text-[11px] capitalize text-[var(--color-subtle)]">
                      {tx.type} · {formatDateTime(tx.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={
                        tx.amount >= 0
                          ? "text-xs font-semibold text-[var(--color-success)]"
                          : "text-xs font-semibold text-[var(--color-danger)]"
                      }
                    >
                      {tx.amount >= 0 ? "+" : ""}
                      {tx.amount}
                    </p>
                    <p className="text-[10px] text-[var(--color-subtle)]">
                      balance {tx.balanceAfter}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
