import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  apiCatalog,
  customerApiAccess,
  planApiAccess,
  subscriptions,
} from "@/lib/schema";
import { getSessionInfo } from "@/lib/session";
import { PageHeader } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { PurchaseButton } from "@/components/customer/purchase-button";

export const metadata: Metadata = { title: "My APIs" };
export const dynamic = "force-dynamic";

export default async function CustomerApisPage() {
  const session = await getSessionInfo();

  const rows = await db
    .select()
    .from(apiCatalog)
    .where(eq(apiCatalog.visibility, "public"))
    .orderBy(asc(apiCatalog.category), asc(apiCatalog.name));

  const accessible = new Set<string>();

  if (session) {
    const granted = await db
      .select({ apiId: customerApiAccess.apiId })
      .from(customerApiAccess)
      .where(eq(customerApiAccess.userId, session.userId));
    for (const row of granted) accessible.add(row.apiId);

    const activePlans = await db
      .select({ planId: subscriptions.planId })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, session.userId),
          eq(subscriptions.status, "active"),
        ),
      );
      if (activePlans.length > 0) {
        const planIds = activePlans.map((row) => row.planId);
        const planApis = await db
          .select({ apiId: planApiAccess.apiId })
          .from(planApiAccess)
          .where(inArray(planApiAccess.planId, planIds));
        for (const row of planApis) accessible.add(row.apiId);
      }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Available APIs"
        description="Everything you can call through the gateway. Purchase a plan to unlock API access."
        actions={
          <Link
            href="/pricing"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
          >
            View plans
          </Link>
        }
      />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-[var(--color-muted)]">
            The API catalog is being prepared. Please check back shortly.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((item) => {
            const hasAccess = accessible.has(item.id);
            return (
              <Card key={item.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold">{item.name}</h3>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--color-subtle)]">
                        GET /api/v1/{item.slug}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[var(--color-muted)]">
                    {item.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                    <span className="text-[11px] text-[var(--color-subtle)]">
                      {item.creditCost} credit(s) · {item.rateLimitPerMinute}/min
                    </span>
                    {hasAccess ? (
                      <Badge variant="success">Included</Badge>
                    ) : (
                      <PurchaseButton apiId={item.id} apiName={item.name} />
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
