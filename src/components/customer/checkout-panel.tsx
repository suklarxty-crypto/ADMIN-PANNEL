"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatNumber } from "@/lib/utils";

export type CheckoutSelection = {
  kind: "plan" | "api";
  planId: string | null;
  apiId: string | null;
  name: string;
  description: string | null;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  currency: string;
  durationDays: number;
  requestQuota: number;
  credits: number;
  tier: string;
  includedApis: { id: string; name: string; slug: string }[];
};

type CouponState = {
  code: string;
  discount: number;
  finalAmount: number;
};

export function CheckoutPanel({
  selection,
  interval,
  userEmail,
}: {
  selection: CheckoutSelection;
  interval: string;
  userEmail: string;
}) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [coupon, setCoupon] = React.useState<CouponState | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [paying, setPaying] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState<string | null>(null);

  async function applyCoupon() {
    setChecking(true);
    setCouponError(null);
    try {
      const response = await fetch("/api/customer/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          planId: selection.planId ?? undefined,
          apiId: selection.apiId ?? undefined,
          billingInterval: interval,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setCoupon(null);
        setCouponError(payload?.error ?? "This coupon could not be applied.");
        return;
      }
      setCoupon({
        code: payload.data.code,
        discount: payload.data.discount,
        finalAmount: payload.data.finalAmount,
      });
    } catch {
      setCouponError("Could not validate this coupon.");
    } finally {
      setChecking(false);
    }
  }

  async function pay() {
    setPaying(true);
    try {
      const response = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selection.planId ?? undefined,
          apiId: selection.apiId ?? undefined,
          billingInterval: interval,
          couponCode: coupon?.code,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not create the order.");
      }

      const payment = await fetch(`/api/customer/orders/${payload.data.id}/pay`, {
        method: "POST",
      });
      const paymentPayload = await payment.json();
      if (!payment.ok) {
        throw new Error(
          paymentPayload?.error ?? "The order was created but payment failed.",
        );
      }

      setConfirmed(payload.data.orderNumber);
      router.refresh();
    } catch (error) {
      setCouponError(
        error instanceof Error ? error.message : "Checkout failed.",
      );
    } finally {
      setPaying(false);
    }
  }

  const finalAmount = coupon ? coupon.finalAmount : selection.finalAmount;
  const totalDiscount = selection.discountAmount + (coupon?.discount ?? 0);

  if (confirmed) {
    return (
      <Card className="border-[rgba(34,197,94,0.35)]">
        <CardContent className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--color-success)]" />
          <h2 className="mt-4 text-lg font-semibold">Payment confirmed</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Order <span className="font-mono">{confirmed}</span> is complete. Your
            access is active now — the API keys and credits are in your dashboard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/dashboard/apis">Go to My APIs</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/orders">View orders</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
              {selection.kind === "plan" ? "Selected plan" : "Selected API"}
            </p>
            <h2 className="mt-1.5 text-base font-semibold">{selection.name}</h2>
            {selection.description ? (
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                {selection.description}
              </p>
            ) : null}
          </div>

          <dl className="grid gap-3 border-t border-[var(--color-border)] pt-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[var(--color-subtle)]">Duration</dt>
              <dd className="mt-0.5">{selection.durationDays} days</dd>
            </div>
            <div>
              <dt className="text-[var(--color-subtle)]">Request allowance</dt>
              <dd className="mt-0.5">
                {formatNumber(selection.requestQuota)} / month
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-subtle)]">Credits</dt>
              <dd className="mt-0.5">{formatNumber(selection.credits)}</dd>
            </div>
            <div>
              <dt className="text-[var(--color-subtle)]">Billing</dt>
              <dd className="mt-0.5 capitalize">{interval}</dd>
            </div>
          </dl>

          {selection.includedApis.length > 0 ? (
            <div className="border-t border-[var(--color-border)] pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
                Included APIs ({selection.includedApis.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selection.includedApis.slice(0, 24).map((api) => (
                  <span
                    key={api.id}
                    className="rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2 py-1 text-[10px] text-[var(--color-muted)]"
                  >
                    {api.name}
                  </span>
                ))}
                {selection.includedApis.length > 24 ? (
                  <span className="rounded-md bg-[var(--color-surface-3)] px-2 py-1 text-[10px] text-[var(--color-subtle)]">
                    +{selection.includedApis.length - 24} more
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="border-t border-[var(--color-border)] pt-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
              Coupon
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Enter coupon code"
                aria-label="Coupon code"
              />
              <Button
                type="button"
                variant="outline"
                onClick={applyCoupon}
                disabled={checking || code.trim().length === 0}
              >
                {checking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Tag className="h-4 w-4" />
                )}
                Apply Coupon
              </Button>
            </div>
            {coupon ? (
              <p className="mt-2 text-[11px] text-[var(--color-success)]">
                Coupon {coupon.code} applied — you save{" "}
                {formatCurrency(coupon.discount / 100, selection.currency)}.
              </p>
            ) : null}
            {couponError ? (
              <p className="mt-2 text-[11px] text-[var(--color-danger)]">
                {couponError}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit lg:sticky lg:top-24">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold">Payment summary</h2>

          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--color-muted)]">Original price</dt>
              <dd>
                {formatCurrency(
                  selection.originalAmount / 100,
                  selection.currency,
                )}
              </dd>
            </div>
            {selection.discountAmount > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--color-muted)]">Plan discount</dt>
                <dd className="text-[var(--color-success)]">
                  −{formatCurrency(
                    selection.discountAmount / 100,
                    selection.currency,
                  )}
                </dd>
              </div>
            ) : null}
            {coupon ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--color-muted)]">
                  Coupon ({coupon.code})
                </dt>
                <dd className="text-[var(--color-success)]">
                  −{formatCurrency(coupon.discount / 100, selection.currency)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3 text-sm font-semibold">
              <dt>Final payable</dt>
              <dd>
                {formatCurrency(finalAmount / 100, selection.currency)}
              </dd>
            </div>
            {totalDiscount > 0 ? (
              <p className="text-right text-[11px] text-[var(--color-subtle)]">
                You save {formatCurrency(totalDiscount / 100, selection.currency)} on
                this order.
              </p>
            ) : null}
          </dl>

          <div className="mt-5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 text-[11px] text-[var(--color-muted)]">
            <p className="font-medium text-[var(--color-foreground)]">
              Payment method
            </p>
            <p className="mt-1">
              The payment provider configured for this deployment processes the
              order. Your subscription is activated only after the provider
              confirms the payment.
            </p>
            <p className="mt-2">Billed to {userEmail}</p>
          </div>

          <Button
            className="mt-5 w-full"
            onClick={pay}
            disabled={paying || finalAmount < 0}
          >
            {paying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            {paying ? "Processing…" : "Pay and activate"}
          </Button>

          <p className="mt-3 text-center text-[10.5px] text-[var(--color-subtle)]">
            By continuing you accept the Terms of Service and Refund Policy.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
