import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description:
    "Terms for using ANSH AFT API PANNEL, including subscriptions, API keys, metering, payments and third-party providers.",
  path: "/legal/terms",
});

const SECTIONS = [
  {
    title: "Using the platform",
    body: "You need an account to purchase plans or generate API keys. You are responsible for keeping your credentials secure, for activity performed with your keys, and for providing accurate information on the contact and support forms. You may not use the platform to break the law, to infringe someone else's rights, or to attempt to access accounts or systems that are not yours.",
  },
  {
    title: "Subscriptions and access",
    body: "Access to an API is granted by a subscription or a direct API purchase. Entitlements, request quotas, rate limits and credit balances are enforced on the server. A plan grants access to the APIs it includes for the duration of its validity period; when that period ends, access is withdrawn automatically.",
  },
  {
    title: "Usage and metering",
    body: "The platform meters every request that reaches the gateway. Credits are deducted when a request is accepted for processing and are not charged for requests rejected before reaching an upstream provider. Request logs are the record used for both metering and support.",
  },
  {
    title: "Third-party providers",
    body: "Some APIs depend on third-party providers outside our control. Their availability, data accuracy and response times are not guaranteed by this platform. When an upstream is unavailable the gateway returns an error and the failed call is not charged.",
  },
  {
    title: "Payments",
    body: "Prices, discounts and validity periods are shown before you confirm an order. A subscription is activated only after the payment is verified by the payment provider. Taxes, where applicable, are added as configured for your region.",
  },
  {
    title: "Changes and termination",
    body: "We may update these terms as the platform evolves; continued use after a change constitutes acceptance. You may stop using the platform and close your account at any time. We may suspend access for abuse, unpaid orders or violations of these terms.",
  },
  {
    title: "Liability",
    body: "The platform is provided on an as-is basis. To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of the APIs, including data inaccuracies returned by upstream providers.",
  },
];

export default function TermsPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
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
