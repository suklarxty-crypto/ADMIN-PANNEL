import type { Metadata } from "next";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { walletDeposits } from "@/lib/schema";
import { requireModule } from "@/lib/session";
import { PageHeader, StatCard } from "@/components/shared";
import { DepositsManager } from "@/components/admin/deposits-manager";
import { formatNumber } from "@/lib/utils";
import { Clock, CheckCircle2, XCircle } from "lucide-react";

export const metadata: Metadata = { title: "Wallet deposits" };
export const dynamic = "force-dynamic";

export default async function AdminDepositsPage() {
  await requireModule("deposits");

  const [pending] = await db
    .select({ count: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${walletDeposits.amount}),0)::int` })
    .from(walletDeposits)
    .where(eq(walletDeposits.status, "pending"));
  const [approved] = await db
    .select({ count: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${walletDeposits.amount}),0)::int` })
    .from(walletDeposits)
    .where(eq(walletDeposits.status, "approved"));
  const [rejected] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(walletDeposits)
    .where(eq(walletDeposits.status, "rejected"));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wallet deposits"
        description="Verify UPI transfers and credit customer wallets. Approvals are recorded in the audit log."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Pending review"
          value={formatNumber(pending?.count ?? 0)}
          hint={`₹${formatNumber((pending?.total ?? 0) / 100)} awaiting verification`}
          icon={<Clock className="h-5 w-5" />}
          tone="warning"
        />
        <StatCard
          label="Approved"
          value={formatNumber(approved?.count ?? 0)}
          hint={`₹${formatNumber((approved?.total ?? 0) / 100)} credited`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Rejected"
          value={formatNumber(rejected?.count ?? 0)}
          hint="No wallet credit issued"
          icon={<XCircle className="h-5 w-5" />}
          tone="danger"
        />
      </div>

      <DepositsManager />
    </div>
  );
}
