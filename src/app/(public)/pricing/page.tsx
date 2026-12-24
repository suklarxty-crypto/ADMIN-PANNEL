import { Tag } from "lucide-react";
import { PricingCards } from "@/components/public/pricing-cards";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { listPlanCards, listPublicCoupons } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { getSessionInfo } from "@/lib/session";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "API Pricing",
  description:
    "Transparent plans for ANSH AFT API PANNEL — monthly, yearly and custom-duration subscriptions with credits and request allowances.",
  path: "/pricing",
});
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const session = await getSessionInfo();
  const [plans, offers] = await Promise.all([listPlanCards(), listPublicCoupons()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          eyebrow="Pricing"
          title="Simple, credit-based pricing"
          description="Every plan includes API keys, the unified gateway and usage analytics. Prices, discounts and validity are read directly from the platform configuration."
        />
      </Reveal>

      <div className="mt-12">
        <PricingCards plans={plans} signedIn={Boolean(session)} compare />
      </div>

      <section className="mt-20">
        <Reveal>
          <SectionHeading
            eyebrow="Offers"
            title="Public offers and coupons"
            description="Apply any public code during checkout. Private or customer-specific codes are never listed here."
          />
        </Reveal>

        {offers.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-8 text-center text-xs text-[var(--color-muted)]">
            There are no public offers running right now. Plan discounts shown
            above are applied automatically at checkout.
          </p>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer, index) => (
              <Reveal key={offer.id} delay={index * 0.06}>
                <div className="flex h-full flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-colors hover:border-[var(--color-primary)]/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(59,130,246,0.14)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7dd3fc]">
                      <Tag className="h-3 w-3" />
                      {offer.type === "percent"
                        ? `${offer.value}% off`
                        : `${formatCurrency(offer.value / 100)} off`}
                    </span>
                    <code className="rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2 py-1 font-mono text-[11px]">
                      {offer.code}
                    </code>
                  </div>
                  <p className="mt-4 flex-1 text-xs leading-relaxed text-[var(--color-muted)]">
                    {offer.description ?? "Public promotional offer."}
                  </p>
                  <dl className="mt-4 space-y-1 text-[11px] text-[var(--color-subtle)]">
                    <div className="flex justify-between gap-3">
                      <dt>Applies to</dt>
                      <dd className="text-[var(--color-muted)]">
                        {offer.appliesTo === "all"
                          ? "All plans and APIs"
                          : offer.appliesTo === "plans"
                            ? "Selected plans"
                            : "Selected APIs"}
                      </dd>
                    </div>
                    {offer.minAmount > 0 ? (
                      <div className="flex justify-between gap-3">
                        <dt>Minimum order</dt>
                        <dd className="text-[var(--color-muted)]">
                          {formatCurrency(offer.minAmount / 100)}
                        </dd>
                      </div>
                    ) : null}
                    {offer.maxDiscount ? (
                      <div className="flex justify-between gap-3">
                        <dt>Maximum discount</dt>
                        <dd className="text-[var(--color-muted)]">
                          {formatCurrency(offer.maxDiscount / 100)}
                        </dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-3">
                      <dt>Valid until</dt>
                      <dd className="text-[var(--color-muted)]">
                        {offer.expiresAt ? formatDate(offer.expiresAt) : "No end date"}
                      </dd>
                    </div>
                    {offer.usageLimit ? (
                      <div className="flex justify-between gap-3">
                        <dt>Uses</dt>
                        <dd className="text-[var(--color-muted)]">
                          {offer.usedCount} / {offer.usageLimit}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  {offer.terms ? (
                    <p className="mt-4 border-t border-[var(--color-border)] pt-3 text-[11px] leading-relaxed text-[var(--color-subtle)]">
                      {offer.terms}
                    </p>
                  ) : null}
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="mt-20 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <h2 className="text-lg font-semibold tracking-tight">
          Need a custom volume or a dedicated provider?
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-[var(--color-muted)]">
          Custom-duration plans and bespoke quotas are configured on request.
          Tell us what you need and we will prepare a plan for your account.
        </p>
        <a
          href="/contact"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-[var(--color-primary)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
        >
          Contact sales
        </a>
      </section>
    </div>
  );
}
