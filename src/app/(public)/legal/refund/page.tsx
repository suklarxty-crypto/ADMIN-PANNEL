import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Refund Policy",
  description:
    "Refund and cancellation policy for ANSH AFT API PANNEL subscriptions, unused time, consumed credits and failed requests.",
  path: "/legal/refund",
});

const SECTIONS = [
  {
    title: "Cancellations",
    body: "You can cancel a subscription at any time from My Subscriptions. A cancelled subscription stays active until the end of the period you have already paid for, and access is withdrawn when that period ends.",
  },
  {
    title: "Refunds for unused time",
    body: "Requests for a refund of an unused portion of a subscription are reviewed individually. Submit a support ticket from your dashboard with the order number and the reason for the request.",
  },
  {
    title: "Consumed credits and requests",
    body: "Credits that have been used for API calls are not refundable, because the corresponding upstream cost has already been incurred. A subscription that has consumed a significant portion of its allowance is generally not eligible for a proportional refund.",
  },
  {
    title: "Failed and rejected requests",
    body: "Requests that are rejected by the gateway — for example because of an invalid key, an exceeded rate limit or an unavailable upstream provider — are not charged and are not counted against your refundable usage.",
  },
  {
    title: "Chargebacks",
    body: "If a payment is reversed through your bank's chargeback process, access to the affected subscription is suspended until the matter is resolved.",
  },
];

export default function RefundPolicyPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Refund Policy</h1>
      <p className="mt-3 text-xs text-[var(--color-subtle)]">
        Last updated {new Date().getFullYear()}
      </p>
      <div className="mt-10 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-base font-semibold">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
