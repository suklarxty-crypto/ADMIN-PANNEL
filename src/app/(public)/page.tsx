import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CreditCard,
  Gauge,
  KeyRound,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroBackdrop } from "@/components/public/hero-backdrop";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { ApiCard } from "@/components/public/api-card";
import { CodeBlock } from "@/components/public/code-block";
import { getCatalogSummary, listPublicApis } from "@/lib/catalog";
import { PLATFORM_TAGLINE } from "@/lib/brand";
import { listPlanCards } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { getSessionInfo } from "@/lib/session";
import { formatCurrency, formatNumber } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "Official API Platform by Ansh Aft",
  description: `${PLATFORM_TAGLINE} Explore ANSH AFT API PANNEL, founded by Ansh Aft.`,
  path: "/",
});

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: Boxes,
    title: "Multiple APIs in one platform",
    body: "Weather, business, developer and verification APIs behind a single authenticated endpoint with consistent JSON responses.",
  },
  {
    icon: TerminalSquare,
    title: "Simple integration",
    body: "One base URL, one bearer token, one response shape. Swap providers without touching your integration code.",
  },
  {
    icon: ShieldCheck,
    title: "Secure API key management",
    body: "Keys are stored as HMAC-SHA-256 hashes, displayed once at creation, and can be rotated or revoked instantly.",
  },
  {
    icon: Gauge,
    title: "Usage monitoring",
    body: "Every request is logged with latency, status and credits charged — filterable by API, key and date.",
  },
  {
    icon: CreditCard,
    title: "Flexible subscription plans",
    body: "Monthly, yearly and custom-duration plans with credits, request allowances and per-key rate limits.",
  },
  {
    icon: KeyRound,
    title: "Centralized API access",
    body: "Access is resolved from your plan, your purchased APIs and your key scope — enforced on the server, never the browser.",
  },
];

const STEPS = [
  {
    title: "Create your account",
    body: "Register with an email and password. You land straight in the customer dashboard with an empty, private workspace.",
  },
  {
    title: "Explore and purchase an API plan",
    body: "Browse the catalog, compare plans, apply a coupon if one is available and complete checkout.",
  },
  {
    title: "Generate a key and integrate",
    body: "Create a scoped API key, copy it once, and start calling the gateway from your application.",
  },
];

const FAQS = [
  {
    question: "Who is Ansh Aft?",
    answer:
      "Ansh Aft is a cyber security researcher, bug finder and the founder of ANSH AFT API PANNEL. His public work focuses on web application security, bug bounty, OSINT and responsible disclosure. The About page contains the official introduction and verified links.",
  },
  {
    question: "What is ANSH AFT API PANNEL?",
    answer:
      "It is an API management platform. Every supported API is exposed through one gateway that handles authentication, quotas, credits, logging and billing, so you integrate once instead of maintaining many upstream integrations.",
  },
  {
    question: "How do I create an account?",
    answer:
      "Choose Register in the navigation, provide an email and a password and your account is created immediately. You can then sign in from the Login page.",
  },
  {
    question: "How can I purchase an API?",
    answer:
      "Open the API catalog, open an API and select a plan, or pick a plan directly from the pricing page. Checkout shows the price, applies any coupon server-side and creates the order and subscription.",
  },
  {
    question: "How do API keys work?",
    answer:
      "A key is shown to you exactly once when it is generated. Only a hash is stored, so it cannot be displayed later — but you can always revoke it and create a replacement.",
  },
  {
    question: "What happens when a subscription expires?",
    answer:
      "Access to the APIs included in that plan is removed on the server as soon as the validity period ends. Your data, keys and history remain available in the dashboard.",
  },
  {
    question: "How can I check API usage?",
    answer:
      "The Usage page in your dashboard charts total, successful and failed requests over time, breaks usage down per API and lists the most recent request log entries.",
  },
  {
    question: "How can I renew a subscription?",
    answer:
      "Open My Subscriptions and select Renew on the plan you want to continue. Renewal creates a new order and extends your validity period once the payment is confirmed.",
  },
  {
    question: "How can I contact support?",
    answer:
      "Use the contact form on this site for pre-sales questions, or open a support ticket from the Support section of your dashboard once you are signed in.",
  },
];

export default async function LandingPage() {
  const session = await getSessionInfo();
  const signedIn = Boolean(session);
  const [summary, apis, plans] = await Promise.all([
    getCatalogSummary(),
    listPublicApis(),
    listPlanCards(),
  ]);

  const featured = apis.slice(0, 6);
  const cheapest = plans.reduce(
    (min, plan) =>
      plan.intervals.monthly.discountedAmount <
      (min?.intervals.monthly.discountedAmount ?? Number.POSITIVE_INFINITY)
        ? plan
        : min,
    plans[0] ?? null,
  );

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-2)]/80 px-3 py-1.5 text-[11px] font-medium text-[var(--color-muted)] backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-success)]" />
                {summary.totalApis} APIs live · {summary.totalPlans} plans ·{" "}
                {summary.totalCategories} categories
              </span>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Powerful APIs.{" "}
                <span className="text-gradient">Simple Integration.</span>{" "}
                Unlimited Possibilities.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--color-muted)]">
                Discover and integrate powerful APIs through one reliable
                platform. Explore available services, manage API access and build
                faster with developer-friendly tools.
              </p>

              <p className="mt-4 text-xs text-[var(--color-subtle)]">
                Founded by{" "}
                <Link
                  href="/about"
                  className="font-medium text-[var(--color-primary)] hover:underline"
                >
                  Ansh Aft
                </Link>
                , cyber security researcher and bug finder.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/api-catalog">
                    Explore APIs <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/pricing">View Pricing</Link>
                </Button>
                <Button size="lg" variant="ghost" asChild>
                  <Link href={signedIn ? "/dashboard" : "/register"}>
                    Get Started
                  </Link>
                </Button>
              </div>

              <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4">
                {[
                  { label: "APIs in catalog", value: formatNumber(summary.totalApis) },
                  { label: "Upstream providers", value: formatNumber(summary.totalProviders) },
                  { label: "Subscription plans", value: formatNumber(summary.totalPlans) },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/70 px-4 py-3 backdrop-blur">
                    <dt className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-xl font-semibold tracking-tight">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <Reveal delay={0.15}>
              <div className="relative">
                <div className="absolute -inset-4 rounded-3xl bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.18),transparent_70%)] blur-2xl" />
                <CodeBlock
                  language="bash"
                  title="Terminal"
                  code={`curl -X GET "$BASE_URL/api/v1/${featured[0]?.slug ?? "weather"}" \\
  -H "Authorization: Bearer $ANSH_API_KEY" \\
  -H "Accept: application/json"

# 200 OK · 1 credit charged
{
  "data": { ... },
  "meta": {
    "request_id": "8f21c0e6-...",
    "credits_used": 1,
    "credits_remaining": 249
  }
}`}
                />
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[
                    { label: "Auth", value: "Bearer key" },
                    { label: "Errors", value: "Standardised" },
                    { label: "Logging", value: "Every call" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-3 py-2.5 text-center backdrop-blur"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-[11px] font-medium">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Why ANSH AFT"
              title="Everything you need to ship against third-party APIs"
              description="The platform handles the repetitive parts of API operations so your team can focus on its own product."
            />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 0.06}>
                <div className="group h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-primary)]/50">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[rgba(59,130,246,0.12)] text-[var(--color-primary)] transition-transform duration-300 group-hover:scale-110">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                    {feature.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Marketplace preview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="API marketplace"
              title="Browse the APIs you can integrate today"
              description="Every listing shows the live configuration — endpoints, limits, plans and pricing — straight from the platform database."
            />
          </Reveal>
          <Button variant="outline" asChild>
            <Link href="/api-catalog">
              View All APIs <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((api, index) => (
            <ApiCard
              key={api.id}
              api={api}
              index={index}
              signedIn={signedIn}
            />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="How it works"
              title="Three steps from sign-up to first request"
            />
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.1}>
                <div className="relative h-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Developer experience */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-2">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="Developer experience"
              title="Documentation written for the first five minutes"
              description="Copy a request, paste it into your stack and go. Examples use the same response envelope the gateway returns in production."
            />
            <div className="mt-8 space-y-3">
              {[
                { label: "Base URL", value: "/api/v1/{api-slug}" },
                { label: "Authentication", value: "Authorization: Bearer <api-key>" },
                { label: "Content type", value: "application/json" },
                { label: "Languages", value: "curl · JavaScript · Python · PHP · Java" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--color-foreground)]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
            <Button className="mt-8" variant="outline" asChild>
              <Link href="/documentation">
                Read the documentation <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="space-y-4">
              <CodeBlock
                language="javascript"
                title="JavaScript"
                code={`const res = await fetch(
  \`${"${BASE_URL}"}/api/v1/${featured[0]?.slug ?? "weather"}\`,
  { headers: { Authorization: \`Bearer ${"${API_KEY}"}\` } }
);

const payload = await res.json();
console.log(payload.data, payload.meta.request_id);`}
              />
              <CodeBlock
                language="bash"
                title="Python"
                code={`import requests

response = requests.get(
    "$BASE_URL/api/v1/${featured[1]?.slug ?? "github"}",
    headers={"Authorization": f"Bearer {API_KEY}"},
    timeout=10,
)

print(response.json()["data"])`}
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Pricing"
              title="Plans that scale with your request volume"
              description="Each plan bundles credits, a monthly request allowance and a set of APIs. Switch plans at any time."
            />
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan, index) => (
              <Reveal key={plan.id} delay={index * 0.06}>
                <div
                  className={`flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${
                    plan.isPopular
                      ? "border-[var(--color-primary)] bg-gradient-to-b from-[rgba(59,130,246,0.12)] to-[var(--color-surface)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]"
                  }`}
                >
                  <h3 className="text-base font-semibold">{plan.name}</h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[var(--color-muted)]">
                    {plan.description}
                  </p>
                  <p className="mt-5 text-2xl font-semibold tracking-tight">
                    {formatCurrency(
                      plan.intervals.monthly.discountedAmount / 100,
                      plan.currency,
                    )}
                    <span className="ml-1 text-[11px] font-normal text-[var(--color-subtle)]">
                      /month
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--color-subtle)]">
                    {formatNumber(plan.credits)} credits ·{" "}
                    {formatNumber(plan.requestQuota)} requests/month
                  </p>
                  <Button
                    className="mt-5"
                    size="sm"
                    variant={plan.isPopular ? "default" : "outline"}
                    asChild
                  >
                    <Link href="/pricing">View plan</Link>
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
          {cheapest ? (
            <p className="mt-6 text-center text-xs text-[var(--color-subtle)]">
              Starting from{" "}
              {formatCurrency(
                cheapest.intervals.monthly.discountedAmount / 100,
                cheapest.currency,
              )}{" "}
              per month. Volume pricing is available on request.
            </p>
          ) : null}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title="Questions developers ask us most"
            description="Still unsure? Send us a message and we will answer directly."
          />
        </Reveal>
        <div className="mt-10 space-y-3">
          {FAQS.slice(0, 6).map((faq, index) => (
            <Reveal key={faq.question} delay={index * 0.05}>
              <details className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 transition-colors open:border-[var(--color-primary)]/50">
                <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">
                  {faq.question}
                </summary>
                <p className="mt-3 text-xs leading-relaxed text-[var(--color-muted)]">
                  {faq.answer}
                </p>
              </details>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Button variant="outline" asChild>
            <Link href="/faq">Read all questions</Link>
          </Button>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/40">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Ready to integrate your first API?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">
              Create an account, pick a plan and generate an API key. Your first
              request can be minutes away.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild>
                <Link href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? "Open dashboard" : "Create your account"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/contact">Talk to us</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
