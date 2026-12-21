import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { plans, subscriptions } from "@/lib/schema";
import { requireCustomer } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { CancelSubscriptionButton } from "@/components/customer/cancel-subscription-button";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscriptions" };
export const dynamic = "force-dynamic";

function periodLength(interval: string, durationDays: number | null) {
  if (interval === "annual") return 365;
  if (interval === "custom") return durationDays ?? 30;
  return 30;
}

export default async function CustomerSubscriptionsPage() {
  const session = await requireCustomer();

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
      planSlug: plans.slug,
      planName: plans.name,
      planTier: plans.tier,
      priceMonthly: plans.priceMonthly,
      priceAnnual: plans.priceAnnual,
      priceCustom: plans.priceCustom,
      durationDays: plans.durationDays,
      credits: plans.credits,
      requestQuota: plans.requestQuota,
      currency: plans.currency,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .where(eq(subscriptions.userId, session.userId))
    .orderBy(desc(subscriptions.createdAt));

  const now = Date.now();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Subscriptions"
        description="The plans your account is currently attached to."
        actions={
          <Link
            href="/dashboard/marketplace"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            Add a plan
          </Link>
        }
      />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              title="No subscriptions"
              description="Subscribe to a plan to unlock the gateway."
              className="border-none bg-transparent"
              action={
                <Link
                  href="/dashboard/marketplace"
                  className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                >
                  View plans
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((row) => {
            const daysRemaining = Math.max(
              0,
              Math.ceil((row.currentPeriodEnd.getTime() - now) / 86_400_000),
            );
            const expired =
              row.currentPeriodEnd.getTime() <= now || row.status !== "active";
            const price =
              row.billingInterval === "annual"
                ? row.priceAnnual
                : row.billingInterval === "custom"
                  ? (row.priceCustom ?? row.priceMonthly)
                  : row.priceMonthly;
            const length = periodLength(row.billingInterval, row.durationDays);
            const unit =
              row.billingInterval === "annual"
                ? "year"
                : row.billingInterval === "custom"
                  ? `${length} days`
                  : "month";

            return (
              <Card key={row.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold">{row.planName}</h3>
                      <p className="mt-0.5 text-[11px] capitalize text-[var(--color-subtle)]">
                        {row.billingInterval} billing
                      </p>
                    </div>
                    <StatusBadge
                      status={
                        expired
                          ? "expired"
                          : row.cancelAtPeriodEnd
                            ? "cancelled"
                            : row.status
                      }
                    />
                  </div>

                  {!expired ? (
                    <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--color-muted)]">
                          {daysRemaining} day{daysRemaining === 1 ? "" : "s"} remaining
                        </span>
                        <span className="text-[var(--color-subtle)]">
                          ends {formatDate(row.currentPeriodEnd)}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-muted)]">Price</dt>
                      <dd className="tabular-nums">
                        {formatCurrency(price / 100, row.currency)} / {unit}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-muted)]">Credits</dt>
                      <dd className="tabular-nums">{row.credits.toLocaleString()}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-muted)]">Request quota</dt>
                      <dd className="tabular-nums">{row.requestQuota.toLocaleString()}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-muted)]">Current period</dt>
                      <dd>
                        {formatDate(row.currentPeriodStart)} →{" "}
                        {formatDate(row.currentPeriodEnd)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[var(--color-muted)]">Started</dt>
                      <dd>{formatDate(row.createdAt)}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-col gap-2 border-t border-[var(--color-border)] pt-3 sm:flex-row">
                    <Link
                      href={`/dashboard/checkout?plan=${row.planId}&interval=${row.billingInterval}`}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-[var(--color-primary)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
                    >
                      Renew subscription
                    </Link>
                    {row.status === "active" && !row.cancelAtPeriodEnd ? (
                      <div className="flex-1">
                        <CancelSubscriptionButton subscriptionId={row.id} />
                      </div>
                    ) : null}
                  </div>

                  {row.cancelAtPeriodEnd && !expired ? (
                    <p className="mt-3 text-[11px] text-[var(--color-warning)]">
                      Cancels at the end of the current period. Renew to keep access.
                    </p>
                  ) : null}
                  {expired ? (
                    <p className="mt-3 text-[11px] text-[var(--color-subtle)]">
                      This subscription has ended. Renew it to restore API access.
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
