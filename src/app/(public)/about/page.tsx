import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, CreditCard, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import { getCatalogSummary } from "@/lib/catalog";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Ansh Aft and ANSH AFT API PANNEL",
  description:
    "ANSH AFT API PANNEL is founded by Ansh Aft, a cyber security researcher and bug finder. Learn what the platform provides and how developers access its APIs.",
};
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const summary = await getCatalogSummary();

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <SectionHeading
          align="left"
          eyebrow="About"
          title="One platform for third-party API access"
          description="ANSH AFT API PANNEL gives developers a single place to discover, subscribe to and call production APIs."
        />
      </Reveal>

      <Reveal delay={0.05}>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-[var(--color-muted)]">
          <p>
            The platform sits between your application and the upstream providers
            that serve the data you need. Instead of integrating each provider
            separately — and owning their rate limits, credential rotation and
            failure handling — you call one gateway with one key.
          </p>
          <p>
            Access is granted through subscriptions. When you purchase a plan or
            an individual API, the platform records that entitlement server-side
            and enforces it on every request, along with per-minute rate limits,
            monthly quotas and a credit balance.
          </p>
          <p>
            Every request is logged with its status, latency and credits
            charged, so you can debug a failed integration, reconcile billing
            and understand your usage without instrumenting your own code.
          </p>
        </div>
      </Reveal>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "APIs in catalog", value: formatNumber(summary.totalApis) },
          { label: "Categories", value: formatNumber(summary.totalCategories) },
          { label: "Upstream providers", value: formatNumber(summary.totalProviders) },
          { label: "Plans", value: formatNumber(summary.totalPlans) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
          >
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-14 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
          Founder
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">Ansh Aft</h2>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
          ANSH AFT API PANNEL is built by <strong className="text-[var(--color-foreground)]">Ansh Aft</strong>,
          a cyber security researcher and bug finder focused on web application
          security, OSINT and responsible disclosure. The platform is an
          extension of that work: reliable API access with security, quotas and
          billing enforced on the server.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://github.com/anshaftofficial"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
          >
            GitHub profile
          </a>
          <a
            href="https://ansh-aft-mail.netlify.app/"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
          >
            ANSH AFT Mail
          </a>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold tracking-tight">Who it is for</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: Users,
              title: "Product teams",
              body: "Teams that need verification, business or location data in their product without operating the upstream integrations themselves.",
            },
            {
              icon: KeyRound,
              title: "Backend developers",
              body: "Engineers who want one stable contract, predictable errors and a single place to rotate credentials.",
            },
            {
              icon: CreditCard,
              title: "Resellers and agencies",
              body: "Businesses that resell API access to their own customers and need per-customer keys, quotas and usage reporting.",
            },
            {
              icon: ShieldCheck,
              title: "Platform owners",
              body: "Operators who need provider credentials encrypted, request logs retained and access entitlements enforced centrally.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
            >
              <item.icon className="h-5 w-5 text-[var(--color-primary)]" />
              <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold tracking-tight">How developers access APIs</h2>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--color-muted)]">
          <p>
            Create an account, choose a plan or a single API, and complete
            checkout. Your entitlement is recorded against your account, and a
            subscription becomes active once the payment is confirmed.
          </p>
          <p>
            Generate an API key from the dashboard. Keys can be scoped, rate
            limited, rotated and revoked at any time, and the raw secret is only
            ever shown once.
          </p>
          <p>
            Call <code className="font-mono text-xs text-[var(--color-foreground)]">/api/v1/&#123;api-slug&#125;</code>{" "}
            with your key in the{" "}
            <code className="font-mono text-xs text-[var(--color-foreground)]">
              Authorization
            </code>{" "}
            header. The gateway validates the key, enforces limits, forwards the
            request upstream and returns a standardised response with usage
            metadata.
          </p>
        </div>
      </section>

      <div className="mt-14 flex flex-wrap gap-3">
        <Link
          href="/api-catalog"
          className="inline-flex h-11 items-center rounded-lg border border-[var(--color-border-strong)] px-5 text-sm font-medium transition-colors hover:border-[var(--color-primary)]"
        >
          <Boxes className="mr-2 h-4 w-4" />
          Explore APIs
        </Link>
        <Link
          href="/register"
          className="inline-flex h-11 items-center rounded-lg bg-[var(--color-primary)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}
