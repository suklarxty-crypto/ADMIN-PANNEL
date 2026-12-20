import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { plans, subscriptions } from "@/lib/schema";
import { getSessionInfo } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { CancelSubscriptionButton } from "@/components/customer/cancel-subscription-button";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscriptions" };
export const dynamic = "force-dynamic";

export default async function CustomerSubscriptionsPage() {
  const session = await getSessionInfo();
  if (!session) return null;

  const rows = await db
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      billingInterval: subscriptions.billingInterval,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      createdAt: subscriptions.createdAt,
      planId: subscriptions.planId,
      planName: plans.name,
      planTier: plans.tier,
      priceMonthly: plans.priceMonthly,
      priceAnnual: plans.priceAnnual,
      credits: plans.credits,
      requestQuota: plans.requestQuota,
      currency: plans.currency,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, session.userId))
    .orderBy(desc(subscriptions.createdAt));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Subscriptions"
        description="The plans your account is currently attached to."
      />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              title="No subscriptions"
              description="Subscribe to a plan to unlock the gateway."
              className="border-none bg-transparent"
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((row) => (
            <Card key={row.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">{row.planName}</h3>
                    <p className="mt-0.5 text-[11px] capitalize text-[var(--color-subtle)]">
                      {row.billingInterval} billing
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>

                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-muted)]">Price</dt>
                    <dd className="tabular-nums">
                      {formatCurrency(
                        (row.billingInterval === "annual"
                          ? row.priceAnnual
                          : row.priceMonthly) / 100,
                        row.currency,
                      )}
                      /{row.billingInterval === "annual" ? "year" : "month"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-muted)]">Credits</dt>
                    <dd className="tabular-nums">{row.credits.toLocaleString()}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-muted)]">Request quota</dt>
                    <dd className="tabular-nums">
                      {row.requestQuota.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--color-muted)]">Current period</dt>
                    <dd>
                      {formatDate(row.currentPeriodStart)} →{" "}
                      {formatDate(row.currentPeriodEnd)}
                    </dd>
                  </div>
                </dl>

                {row.status === "active" && !row.cancelAtPeriodEnd ? (
                  <div className="mt-4 border-t border-[var(--color-border)] pt-3">
                    <CancelSubscriptionButton subscriptionId={row.id} />
                  </div>
                ) : null}
                {row.cancelAtPeriodEnd ? (
                  <p className="mt-4 border-t border-[var(--color-border)] pt-3 text-[11px] text-[var(--color-warning)]">
                    Cancels at the end of the current period.
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
