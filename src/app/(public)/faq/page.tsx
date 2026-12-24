import Link from "next/link";
import { FaqAccordion } from "@/components/public/faq-accordion";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description:
    "Answers about accounts, plans, API keys, subscriptions, usage and support on ANSH AFT API PANNEL, the official platform by Ansh Aft.",
  path: "/faq",
});

const FAQS = [
  {
    question: "What is ANSH AFT API PANNEL?",
    answer:
      "It is an API management platform. Every supported API is exposed through a single gateway that handles authentication, quotas, credits, request logging and billing, so you integrate once instead of maintaining many upstream integrations.",
  },
  {
    question: "How do I create an account?",
    answer:
      "Choose Register in the navigation, provide an email and a password and your account is created immediately. You can then sign in from the Login page and land in your customer dashboard.",
  },
  {
    question: "How can I purchase an API?",
    answer:
      "Open the API catalog, open an API and select a plan, or pick a plan directly from the pricing page. Checkout shows the price, applies any coupon server-side and creates the order and subscription once payment is confirmed.",
  },
  {
    question: "How do API keys work?",
    answer:
      "A key is shown to you exactly once when it is generated. Only a hash is stored, so it cannot be displayed later — but you can always revoke it and create a replacement. Each key can be scoped to specific APIs and given its own rate limit.",
  },
  {
    question: "What happens when a subscription expires?",
    answer:
      "Access to the APIs included in that plan is removed on the server as soon as the validity period ends, and requests start returning an access error. Your data, keys and request history remain available in the dashboard, and you can renew at any time.",
  },
  {
    question: "How can I check API usage?",
    answer:
      "The Usage page in your dashboard charts total, successful and failed requests over time, breaks usage down per API and lists the most recent request log entries with status codes and timings.",
  },
  {
    question: "How can I renew a subscription?",
    answer:
      "Open My Subscriptions and select Renew on the plan you want to continue. Renewal creates a new order and extends your validity period once the payment is confirmed.",
  },
  {
    question: "How can I contact support?",
    answer:
      "Use the contact form on this site for pre-sales questions, or open a support ticket from the Support section of your dashboard once you are signed in. Tickets keep their full history so nothing is lost between replies.",
  },
  {
    question: "Can I change the rate limit of my API key?",
    answer:
      "Yes. Each key carries its own per-minute limit and monthly quota, and both can be adjusted from My API Keys. A key can never exceed the limits configured for the API itself or the allowance of your plan.",
  },
  {
    question: "Which payment methods are supported?",
    answer:
      "The checkout uses the payment provider configured for this deployment. The exact methods and their status are shown on the checkout page before you confirm the order — no subscription is activated before the payment is verified.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="The questions developers ask us most often. If yours is not here, get in touch and we will answer directly."
        />
      </Reveal>

      <div className="mt-10">
        <FaqAccordion items={FAQS} />
      </div>

      <div className="mt-10 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
        <h2 className="text-lg font-semibold tracking-tight">Still have a question?</h2>
        <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
          Send us the details and we will get back to you with an answer.
        </p>
        <Link
          href="/contact"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-[var(--color-primary)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
        >
          Contact us
        </Link>
      </div>
    </div>
  );
}
