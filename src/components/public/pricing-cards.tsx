"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { PublicPlanCard } from "@/lib/pricing";

type Interval = "monthly" | "annual";

export function PricingCards({
  plans,
  signedIn = false,
  compare = false,
}: {
  plans: PublicPlanCard[];
  signedIn?: boolean;
  compare?: boolean;
}) {
  const [interval, setInterval] = React.useState<Interval>("monthly");
  const reduce = useReducedMotion();

  if (plans.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center text-sm text-[var(--color-muted)]">
        No plans have been published yet. Please check back shortly.
      </div>
    );
  }

  const buyHref = (slug: string) =>
    signedIn
      ? `/dashboard/checkout?plan=${slug}&interval=${interval}`
      : `/login?next=${encodeURIComponent(
          `/dashboard/checkout?plan=${slug}&interval=${interval}`,
        )}`;

  return (
    <div>
      <div className="mx-auto mb-8 flex w-fit items-center gap-1 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] p-1">
        {(["monthly", "annual"] as Interval[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setInterval(value)}
            className="relative rounded-lg px-4 py-1.5 text-xs font-medium capitalize text-[var(--color-muted)] transition-colors"
          >
            {interval === value ? (
              <motion.span
                layoutId="pricing-interval"
                className="absolute inset-0 rounded-lg bg-[var(--color-primary)]"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            ) : null}
            <span className={`relative ${interval === value ? "text-white" : ""}`}>
              {value}
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan, index) => {
          const pricing =
            interval === "monthly" ? plan.intervals.monthly : plan.intervals.annual;
          const popular = plan.isPopular;
          return (
            <motion.div
              key={plan.id}
              initial={reduce ? undefined : { opacity: 0, y: 24 }}
              whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{
                duration: 0.55,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 transition-all duration-300 ${
                popular
                  ? "border-[var(--color-primary)] bg-gradient-to-b from-[rgba(59,130,246,0.12)] to-[var(--color-surface)] shadow-[0_30px_70px_-40px_rgba(59,130,246,0.9)]"
                  : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]"
              }`}
            >
              {popular ? (
                <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3" />
                  Popular
                </span>
              ) : null}

              <h3 className="text-lg font-semibold tracking-tight">{plan.name}</h3>
              <p className="mt-2 min-h-[38px] text-xs leading-relaxed text-[var(--color-muted)]">
                {plan.description ?? "Access to the gateway, API keys and analytics."}
              </p>

              <div className="mt-5 space-y-1">
                {pricing.originalAmount > pricing.discountedAmount ? (
                  <p className="text-xs text-[var(--color-subtle)] line-through">
                    {formatCurrency(pricing.originalAmount / 100, plan.currency)}
                  </p>
                ) : null}
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight">
                    {formatCurrency(pricing.discountedAmount / 100, plan.currency)}
                  </span>
                  <span className="text-xs text-[var(--color-subtle)]">
                    /{interval === "annual" ? "year" : "month"}
                  </span>
                </div>
                {pricing.discountAmount > 0 ? (
                  <p className="text-[11px] font-medium text-[var(--color-success)]">
                    Save {formatCurrency(pricing.discountAmount / 100, plan.currency)} (
                    {pricing.planDiscountPercent}% off)
                  </p>
                ) : (
                  <p className="text-[11px] text-[var(--color-subtle)]">
                    {pricing.durationDays} days of validity
                  </p>
                )}
              </div>

              <ul className="mt-6 flex-1 space-y-2.5">
                <li className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                  {formatNumber(plan.credits)} gateway credits
                </li>
                <li className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                  {formatNumber(plan.requestQuota)} requests per month
                </li>
                <li className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                  {plan.includedApis.length} APIs included
                </li>
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-xs text-[var(--color-muted)]"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-6 grid gap-2">
                <Button asChild={!popular} variant={popular ? "default" : "outline"}>
                  <Link href={buyHref(plan.slug)}>
                    Buy Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={buyHref(plan.slug)}>Choose Plan</Link>
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {compare ? <PlanComparisonTable plans={plans} /> : null}
    </div>
  );
}

export function PlanComparisonTable({ plans }: { plans: PublicPlanCard[] }) {
  if (plans.length === 0) return null;

  const rows: { label: string; render: (plan: PublicPlanCard) => string }[] = [
    { label: "Price", render: (p) => formatCurrency(p.intervals.monthly.discountedAmount / 100, p.currency) },
    { label: "Credits", render: (p) => formatNumber(p.credits) },
    { label: "Requests / month", render: (p) => formatNumber(p.requestQuota) },
    { label: "APIs included", render: (p) => String(p.includedApis.length) },
    { label: "Validity", render: (p) => `${p.intervals.monthly.durationDays} days` },
  ];

  return (
    <div className="mt-10 overflow-x-auto rounded-2xl border border-[var(--color-border)]">
      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[var(--color-surface-2)]">
            <th className="px-4 py-3 font-medium text-[var(--color-subtle)]">Feature</th>
            {plans.map((plan) => (
              <th
                key={plan.id}
                className="px-4 py-3 font-medium text-[var(--color-foreground)]"
              >
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-[var(--color-border)]">
              <td className="px-4 py-3 text-[var(--color-muted)]">{row.label}</td>
              {plans.map((plan) => (
                <td key={plan.id} className="px-4 py-3 text-[var(--color-foreground)]">
                  {row.render(plan)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
