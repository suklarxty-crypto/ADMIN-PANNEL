import Link from "next/link";
import { Boxes, CreditCard, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/public/reveal";
import {
  GITHUB_PROFILE,
  MAIL_PROJECT,
  PLATFORM_NAME,
} from "@/lib/brand";
import { getCatalogSummary } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { getSetting } from "@/lib/settings";
import { formatNumber } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "About Ansh Aft",
  description:
    "Meet Ansh Aft, founder of ANSH AFT API PANNEL — a cyber security researcher and bug finder. See the official introduction, real projects, skills and contact links.",
  path: "/about",
});
export const dynamic = "force-dynamic";

const SKILLS = [
  "Cyber security",
  "Web application security",
  "Bug bounty",
  "OSINT",
  "API security",
  "Responsible disclosure",
];

export default async function AboutPage() {
  const [summary, supportEmail, socialLinks] = await Promise.all([
    getCatalogSummary(),
    getSetting<string>("public.support_email", ""),
    getSetting<{ label: string; url: string }[]>("public.social_links", []),
  ]);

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
          <strong className="text-[var(--color-foreground)]">Ansh Aft</strong> is
          a cyber security researcher and bug finder, and the founder of{" "}
          {PLATFORM_NAME}. His public work focuses on web application security,
          bug bounty, OSINT and responsible disclosure. This platform is an
          extension of that work: reliable API access with security, quotas and
          billing enforced on the server.
        </p>

        <div className="mt-7">
          <h3 className="text-sm font-semibold">Skills and interests</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {SKILLS.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-[var(--color-border-strong)] px-3 py-1 text-[11px] text-[var(--color-muted)]"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7">
          <h3 className="text-sm font-semibold">Official projects</h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--color-muted)]">
            <li>
              <Link
                href="/"
                className="font-semibold text-[var(--color-foreground)] hover:text-[var(--color-primary)]"
              >
                {PLATFORM_NAME}
              </Link>{" "}
              — the API gateway and marketplace documented on this website.
            </li>
            <li>
              <a
                href={MAIL_PROJECT}
                target="_blank"
                rel="noreferrer noopener"
                className="text-[var(--color-primary)] hover:underline"
              >
                ANSH AFT Mail
              </a>{" "}
              — a mail project founded by Ansh Aft.
            </li>
          </ul>
        </div>

        <div className="mt-7">
          <h3 className="text-sm font-semibold">Official links and contact</h3>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href={GITHUB_PROFILE}
              target="_blank"
              rel="me noreferrer noopener"
              className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
            >
              GitHub profile
            </a>
            <a
              href={MAIL_PROJECT}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
            >
              ANSH AFT Mail
            </a>
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
            >
              Contact page
            </Link>
            {supportEmail ? (
              <a
                href={`mailto:${supportEmail}`}
                className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
              >
                Email support
              </a>
            ) : null}
            {Array.isArray(socialLinks)
              ? socialLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="me noreferrer noopener"
                    className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-medium transition-colors hover:border-[var(--color-primary)]"
                  >
                    {link.label}
                  </a>
                ))
              : null}
          </div>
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
