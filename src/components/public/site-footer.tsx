import Link from "next/link";
import { GITHUB_PROFILE, PLATFORM_NAME } from "@/lib/brand";
import { getSetting } from "@/lib/settings";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Platform",
    links: [
      { label: "Home", href: "/" },
      { label: "Explore APIs", href: "/api-catalog" },
      { label: "Pricing", href: "/pricing" },
      { label: "Documentation", href: "/documentation" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Login", href: "/login" },
      { label: "Register", href: "/register" },
      { label: "Customer Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Support", href: "/dashboard/support" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/legal/privacy" },
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Refund Policy", href: "/legal/refund" },
    ],
  },
];

export async function SiteFooter() {
  const social = await getSetting<
    { label: string; url: string; icon?: string }[]
  >("public.social_links", []);
  const supportEmail = await getSetting<string>("public.support_email", "");

  return (
    <footer className="relative border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] text-xs font-bold text-white">
                AA
              </span>
              <span className="text-sm font-semibold tracking-tight">{PLATFORM_NAME}</span>
            </div>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-[var(--color-muted)]">
              One platform to discover, subscribe to and integrate production
              APIs — with unified authentication, quotas, credits and analytics.
            </p>
            {supportEmail ? (
              <a
                href={`mailto:${supportEmail}`}
                className="mt-4 inline-flex text-xs text-[var(--color-primary)] hover:underline"
              >
                {supportEmail}
              </a>
            ) : null}
            {Array.isArray(social) && social.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-3">
                {social.map((item) => (
                  <a
                    key={item.url}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-lg border border-[var(--color-border-strong)] px-3 py-1.5 text-[11px] text-[var(--color-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-foreground)]"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-subtle)]">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-xs text-[var(--color-muted)] transition-colors hover:text-[var(--color-foreground)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--color-border)] pt-6 text-[11px] text-[var(--color-subtle)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {PLATFORM_NAME}. All rights reserved.
          </p>
          <p>
            Built for developers who ship. Founded by{" "}
            <a
              href={GITHUB_PROFILE}
              target="_blank"
              rel="me noreferrer noopener"
              className="text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
            >
              Ansh Aft
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
