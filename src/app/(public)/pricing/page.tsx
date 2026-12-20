import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { plans } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const rows = await db
    .select()
    .from(plans)
    .where(eq(plans.status, "active"))
    .orderBy(asc(plans.sortOrder));

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Simple, credit-based pricing
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
          Every plan includes API keys, the unified gateway and usage analytics.
          You pay for the calls you make.
        </p>
      </div>

      {rows.length === 0 ? (
        <Card className="mx-auto mt-12 max-w-lg">
          <CardContent className="p-6 text-center text-sm text-[var(--color-muted)]">
            No plans have been published yet. Check back shortly.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {rows.map((plan) => {
            const features = Array.isArray(plan.features)
              ? (plan.features as string[])
              : [];
            return (
              <Card
                key={plan.id}
                className={
                  plan.tier === "pro"
                    ? "relative overflow-hidden border-[var(--color-primary)]"
                    : ""
                }
              >
                {plan.tier === "pro" ? (
                  <span className="absolute right-4 top-4 rounded-full bg-[rgba(59,130,246,0.16)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7dd3fc]">
                    Popular
                  </span>
                ) : null}
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold capitalize">{plan.name}</h2>
                  <p className="mt-1 min-h-[40px] text-xs leading-relaxed text-[var(--color-muted)]">
                    {plan.description ??
                      "Access to the Zenith API Cloud gateway and your API keys."}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold tracking-tight">
                      {formatCurrency(plan.priceMonthly / 100, plan.currency)}
                    </span>
                    <span className="text-xs text-[var(--color-subtle)]">
                      /month
                    </span>
                  </div>
                  {plan.priceAnnual > 0 ? (
                    <p className="mt-1 text-xs text-[var(--color-subtle)]">
                      {formatCurrency(plan.priceAnnual / 100, plan.currency)} billed
                      annually
                    </p>
                  ) : null}

                  <ul className="mt-6 space-y-2.5">
                    <li className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                      {plan.credits.toLocaleString()} credits included
                    </li>
                    <li className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                      {plan.requestQuota.toLocaleString()} requests per month
                    </li>
                    {features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs text-[var(--color-muted)]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="mt-6 w-full"
                    variant={plan.tier === "pro" ? "default" : "outline"}
                    asChild
                  >
                    <Link href="/register">Get started</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
