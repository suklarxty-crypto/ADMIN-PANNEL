import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CheckoutPanel } from "@/components/customer/checkout-panel";
import { requireCustomer } from "@/lib/session";
import { listPlanCards, priceForApi } from "@/lib/pricing";
import { getWallet } from "@/lib/wallet";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

type Search = {
  plan?: string;
  api?: string;
  interval?: string;
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const session = await requireCustomer();
  const wallet = await getWallet(session.userId);
  const params = await searchParams;
  const interval =
    params.interval === "annual" || params.interval === "custom"
      ? params.interval
      : "monthly";

  let selection:
    | {
        kind: "plan";
        planId: string;
        name: string;
        description: string | null;
        originalAmount: number;
        discountAmount: number;
        finalAmount: number;
        currency: string;
        durationDays: number;
        requestQuota: number;
        credits: number;
        includedApis: { id: string; name: string; slug: string }[];
        tier: string;
      }
    | {
        kind: "api";
        apiId: string;
        name: string;
        slug: string;
        description: string;
        originalAmount: number;
        discountAmount: number;
        finalAmount: number;
        currency: string;
        durationDays: number;
        requestQuota: number;
        credits: number;
        includedApis: { id: string; name: string; slug: string }[];
        tier: string;
      }
    | null = null;

  if (params.plan) {
    const cards = await listPlanCards();
    const card = cards.find((item) => item.slug === params.plan);
    if (!card) notFound();
    const pricing =
      interval === "annual" ? card.intervals.annual : card.intervals.monthly;
    selection = {
      kind: "plan",
      planId: card.id,
      name: card.name,
      description: card.description,
      originalAmount: pricing.originalAmount,
      discountAmount: pricing.discountAmount,
      finalAmount: pricing.discountedAmount,
      currency: card.currency,
      durationDays: pricing.durationDays,
      requestQuota: card.requestQuota,
      credits: card.credits,
      includedApis: card.includedApis.map((api) => ({
        id: api.id,
        name: api.name,
        slug: api.slug,
      })),
      tier: card.tier,
    };
  } else if (params.api) {
    const pricing = await priceForApi(params.api);
    if (!pricing) notFound();
    const api = pricing.api;
    const plan = pricing.plan;
    const planCard = plan
      ? (await listPlanCards()).find((item) => item.id === plan.id)
      : null;
    selection = {
      kind: "api",
      apiId: api.id,
      name: api.name,
      slug: api.slug,
      description: api.description,
      originalAmount: pricing.amount,
      discountAmount: 0,
      finalAmount: pricing.amount,
      currency: pricing.currency,
      durationDays: 30,
      requestQuota: plan?.requestQuota ?? api.monthlyQuota,
      credits: plan?.credits ?? 0,
      includedApis: planCard
        ? planCard.includedApis.map((entry) => ({
            id: entry.id,
            name: entry.name,
            slug: entry.slug,
          }))
        : [{ id: api.id, name: api.name, slug: api.slug }],
      tier: plan?.tier ?? "starter",
    };
  } else {
    const cards = await listPlanCards();
    const fallback = cards[0];
    if (!fallback) notFound();
    const pricing =
      interval === "annual" ? fallback.intervals.annual : fallback.intervals.monthly;
    selection = {
      kind: "plan",
      planId: fallback.id,
      name: fallback.name,
      description: fallback.description,
      originalAmount: pricing.originalAmount,
      discountAmount: pricing.discountAmount,
      finalAmount: pricing.discountedAmount,
      currency: fallback.currency,
      durationDays: pricing.durationDays,
      requestQuota: fallback.requestQuota,
      credits: fallback.credits,
      includedApis: fallback.includedApis.map((api) => ({
        id: api.id,
        name: api.name,
        slug: api.slug,
      })),
      tier: fallback.tier,
    };
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link
        href="/dashboard/marketplace"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted)] transition-colors hover:text-[var(--color-foreground)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to marketplace
      </Link>

      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Checkout
        </h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Review your selection, apply a coupon and complete the order. Access is
          activated only after the payment is confirmed.
        </p>
      </div>

      <CheckoutPanel
        userEmail={session.email}
        selection={{
          kind: selection.kind,
          planId: selection.kind === "plan" ? selection.planId : null,
          apiId: selection.kind === "api" ? selection.apiId : null,
          name: selection.name,
          description: selection.description,
          originalAmount: selection.originalAmount,
          discountAmount: selection.discountAmount,
          finalAmount: selection.finalAmount,
          currency: selection.currency,
          durationDays: selection.durationDays,
          requestQuota: selection.requestQuota,
          credits: selection.credits,
          tier: selection.tier,
          includedApis: selection.includedApis,
        }}
        interval={interval}
        walletBalance={wallet.balance}
      />

      <p className="flex items-center justify-center gap-2 text-[11px] text-[var(--color-subtle)]">
        <ShieldCheck className="h-3.5 w-3.5" />
        Prices are calculated on the server from live plan configuration — the
        browser never sets an amount.
      </p>

      <p className="text-center text-[11px] text-[var(--color-subtle)]">
        Subtotal {formatCurrency(selection.originalAmount / 100, selection.currency)}{" "}
        before any coupon discount.
      </p>
    </div>
  );
}
