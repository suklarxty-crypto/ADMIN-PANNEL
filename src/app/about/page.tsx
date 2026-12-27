import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Ban,
  HeartHandshake,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";

import { Reveal } from "@/components/reveal";
import { StructuredData } from "@/components/structured-data";
import { GithubIcon } from "@/components/github-icon";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about AFT Vehicle Info, an independent free Indian vehicle registration lookup platform founded by ANSH AFT — no CAPTCHA, no paywall, no data selling.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About AFT Vehicle Info",
    description:
      "An independent, free Indian vehicle lookup platform founded by ANSH AFT. Built for clarity, not clicks.",
    type: "website",
    siteName: "AFT Vehicle Info",
    locale: "en_IN",
    url: "/about",
  },
  twitter: {
    card: "summary",
    title: "About AFT Vehicle Info",
    description: "Independent, free Indian vehicle lookup founded by ANSH AFT.",
  },
  robots: { index: true, follow: true },
};

export default function AboutPage() {
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: "https://aft-vehicle-info.vercel.app/about",
      name: "About AFT Vehicle Info",
      description:
        "Learn about AFT Vehicle Info, an independent free Indian vehicle registration lookup platform founded by ANSH AFT.",
      isPartOf: { "@id": "https://aft-vehicle-info.vercel.app/#website" },
      inLanguage: "en-IN",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://aft-vehicle-info.vercel.app/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "About",
          item: "https://aft-vehicle-info.vercel.app/about",
        },
      ],
    },
  ];

  return (
    <>
      <StructuredData data={schema} />
      <section className="about-hero">
        <div className="container-wide">
          <p className="eyebrow">About the platform</p>
          <h1 className="display" style={{ marginTop: 16, maxWidth: "15ch", fontSize: "clamp(2.6rem, 8vw, 4.4rem)" }}>
            Built for clarity, not clicks.
          </h1>
          <p style={{ marginTop: 18, maxWidth: "62ch", fontSize: 15, lineHeight: 1.75, color: "var(--color-ink-soft)" }}>
            AFT VEHICLE INFO is an independent vehicle information platform for India. It exists to
            make one job simple: reading the registration details of a vehicle with a quick email
            sign-in, without a paywall, a CAPTCHA or a detour into unrelated services.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container-wide">
          <div className="about-grid">
            <Reveal>
              <div>
                <p className="eyebrow">The idea</p>
                <h2 className="display" style={{ marginTop: 12, fontSize: "clamp(2rem, 4.8vw, 2.8rem)" }}>
                  Fewer features. A better answer.
                </h2>
                <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--color-ink-soft)" }}>
                    Most vehicle websites try to do everything at once — challans, payments, wallet
                    top-ups, support desks and account dashboards. That clutter makes a simple
                    lookup slower and less trustworthy.
                  </p>
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--color-ink-soft)" }}>
                    This platform takes the opposite approach. It offers only a vehicle lookup, with
                    a clear result card and an honest note when a field is unavailable. The
                    interface is deliberately calm: warm paper tones, strong typography and plenty
                    of room to read.
                  </p>
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--color-ink-soft)" }}>
                    The service is free. There are no premium plans, memberships or paid reports. A
                    lightweight server-side session and fair-use limits keep it that way for
                    everyone.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className="card card-solid founder-card">
                <span className="avatar">A</span>
                <p className="eyebrow" style={{ marginTop: 18 }}>
                  Founder
                </p>
                <h2>ANSH AFT</h2>
                <p>
                  Independent developer and builder. AFT VEHICLE INFO is a focused product from the
                  ANSH AFT project family — designed, built and operated with an emphasis on
                  privacy and restraint.
                </p>
                <a
                  href="https://anshaftofficial.github.io/"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn btn-primary"
                  style={{ marginTop: 20, width: "100%" }}
                >
                  <GithubIcon size={16} />
                  Visit the GitHub project
                  <ArrowUpRight size={15} />
                </a>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 14 }}>
                  <span className="pill">
                    <Sparkles size={12} />
                    Founded by ANSH AFT
                  </span>
                  <span className="pill">
                    <UserRoundCheck size={12} />
                    Independent
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-wide">
          <Reveal>
            <div className="section-head">
              <p className="eyebrow">Principles</p>
              <h2 className="display">What we protect, and what we leave out.</h2>
            </div>
          </Reveal>
          <div className="value-grid">
            {[
              {
                icon: HeartHandshake,
                title: "Free for everyone",
                copy: "No subscription, no premium tier, no payment gateway and no verification fee. Every public feature is available without paying.",
              },
              {
                icon: LockKeyhole,
                title: "Full transparency",
                copy: "The result card shows every field the source registry returns — chassis, engine and owner details included. We do not sell data, run ad trackers or build an advertising profile.",
              },
              {
                icon: ShieldCheck,
                title: "Security on the server",
                copy: "Credentials stay server-side. Requests are validated, rate-limited and protected by signed sessions and short-lived tokens.",
              },
              {
                icon: Ban,
                title: "No admin surface",
                copy: "There is no admin dashboard, admin login or public management UI on this website. Configuration is handled through the deployment environment.",
              },
              {
                icon: Search,
                title: "Vehicle lookup only",
                copy: "Challan checking, challan history, fine information and payment services are intentionally not part of this platform.",
              },
              {
                icon: UserRoundCheck,
                title: "No CAPTCHA",
                copy: "Real visitors should not have to solve puzzles. Protection is measured and server-side, with temporary limits instead of permanent blocks.",
              },
            ].map(({ icon: Icon, title, copy }, index) => (
              <Reveal key={title} delay={(index % 2) * 60}>
                <div className="card value-card" style={{ height: "100%" }}>
                  <span className="field-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <h3 style={{ marginTop: 14 }}>{title}</h3>
                  <p>{copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container-wide">
          <div className="cta-band">
            <div>
              <h2 className="display">Try the lookup.</h2>
              <p>One registration number. Email sign-in and no upsell.</p>
            </div>
            <div>
              <Link href="/lookup" className="btn btn-accent">
                <Search size={16} />
                Check a vehicle
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
