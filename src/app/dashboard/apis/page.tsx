import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { apiUsageLogs } from "@/lib/schema";
import { requireCustomer } from "@/lib/session";
import { resolveCustomerApis } from "@/lib/access";
import { PageHeader } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/primitives";
import { PurchaseButton } from "@/components/customer/purchase-button";
import { CopyEndpointButton } from "@/components/customer/copy-endpoint-button";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "My APIs" };
export const dynamic = "force-dynamic";

export default async function CustomerApisPage() {
  const session = await requireCustomer();
  const access = await resolveCustomerApis(session.userId);

  const owned = [...access.values()].filter((entry) => entry.hasAccess);

  const usageRows = owned.length
    ? await db
        .select({
          apiId: apiUsageLogs.apiId,
          total: sql<number>`count(*)::int`,
        })
        .from(apiUsageLogs)
        .where(
          and(
            eq(apiUsageLogs.userId, session.userId),
            inArray(
              apiUsageLogs.apiId,
              owned.map((entry) => entry.api.id),
            ),
          ),
        )
        .groupBy(apiUsageLogs.apiId)
    : [];

  const usageByApi = new Map(usageRows.map((row) => [row.apiId, row.total ?? 0]));

  const catalogue = [...access.values()]
    .filter((entry) => entry.api.status === "active")
    .sort((a, b) => a.api.name.localeCompare(b.api.name));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My APIs"
        description="APIs you have access to through a subscription or a direct purchase, with live usage."
        actions={
          <Link
            href="/dashboard/marketplace"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            Browse marketplace
          </Link>
        }
      />

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
          Purchased & included ({owned.length})
        </h2>

        {owned.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-sm font-medium">You do not have access to any API yet</p>
              <p className="mx-auto mt-2 max-w-md text-xs text-[var(--color-muted)]">
                Choose a plan in the marketplace or purchase an API directly. Access
                activates as soon as your payment is confirmed.
              </p>
              <Link
                href="/dashboard/marketplace"
                className="mt-5 inline-flex h-9 items-center rounded-lg bg-[var(--color-primary)] px-4 text-xs font-medium text-white"
              >
                Explore APIs
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {owned.map((entry) => {
              const api = entry.api;
              const used = usageByApi.get(api.id) ?? 0;
              const quota = api.monthlyQuota || 0;
              const percent = quota > 0 ? Math.min(100, (used / quota) * 100) : 0;
              const plan = entry.entitlements.find((e) => e.source === "plan");
              const purchase = entry.entitlements.find((e) => e.source === "purchase");

              return (
                <Card key={api.id} className="overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold">{api.name}</h3>
                          <StatusBadge status={api.status} />
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                          GET /api/v1/{api.slug}
                        </p>
                      </div>
                      <Badge variant="success">
                        {api.maintenanceMode ? "Maintenance" : "Active"}
                      </Badge>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--color-muted)]">
                      {api.description}
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-4 text-[11px]">
                      <div>
                        <dt className="text-[var(--color-subtle)]">Source</dt>
                        <dd className="mt-0.5 text-[var(--color-foreground)]">
                          {plan
                            ? `Plan — ${plan.planName}`
                            : purchase
                              ? "Direct purchase"
                              : "Granted"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-subtle)]">Purchased</dt>
                        <dd className="mt-0.5 text-[var(--color-foreground)]">
                          {purchase
                            ? (purchase.grantedAt?.toISOString().slice(0, 10) ?? "—")
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-subtle)]">Activated</dt>
                        <dd className="mt-0.5 text-[var(--color-foreground)]">
                          {purchase
                            ? (purchase.grantedAt?.toISOString().slice(0, 10) ?? "—")
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-subtle)]">Expires</dt>
                        <dd className="mt-0.5 text-[var(--color-foreground)]">
                          {plan?.expiresAt
                            ? plan.expiresAt.toISOString().slice(0, 10)
                            : purchase
                              ? "No expiry"
                              : "—"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--color-subtle)]">
                          {formatNumber(used)} of {formatNumber(quota)} requests used
                        </span>
                        <span className="text-[var(--color-muted)]">
                          {formatNumber(Math.max(0, quota - used))} remaining
                        </span>
                      </div>
                      <div className="mt-2">
                        <Progress value={percent} />
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link
                        href={`/api-catalog/${api.slug}`}
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        View API Details
                      </Link>
                      <Link
                        href="/dashboard/documentation"
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        Documentation
                      </Link>
                      <CopyEndpointButton slug={api.slug} />
                      <Link
                        href="/dashboard/api-keys"
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        View API Key
                      </Link>
                      <Link
                        href={`/dashboard/usage?api=${api.slug}`}
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        Check Usage
                      </Link>
                      <Link
                        href="/dashboard/subscriptions"
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        Renew Subscription
                      </Link>
                      <Link
                        href="/dashboard/orders"
                        className="inline-flex h-8 items-center rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
                      >
                        View Purchase Details
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
          Full catalog ({catalogue.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalogue.map((entry) => (
            <Card key={entry.api.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-semibold">{entry.api.name}</h3>
                    <p className="text-[10px] text-[var(--color-subtle)]">
                      {entry.api.category}
                    </p>
                  </div>
                  {entry.hasAccess ? (
                    <Badge variant="success">Included</Badge>
                  ) : (
                    <PurchaseButton
                      apiId={entry.api.id}
                      apiName={entry.api.name}
                      label="Buy now"
                    />
                  )}
                </div>
                <Link
                  href={`/api-catalog/${entry.api.slug}`}
                  className="mt-3 inline-block text-[11px] text-[var(--color-primary)] hover:underline"
                >
                  View details →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
