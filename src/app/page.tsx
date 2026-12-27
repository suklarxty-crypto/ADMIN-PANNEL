import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CarFront,
  Check,
  ClipboardCheck,
  FileText,
  Fuel,
  Gauge,
  KeyRound,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Timer,
  UserRoundCheck,
  Wrench,
} from "lucide-react";

import { FieldIcon } from "@/components/field-icon";
import { GithubIcon } from "@/components/github-icon";
import { HeroSearch } from "@/components/hero-search";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

const recordFields = [
  { icon: CarFront, title: "Maker & model", copy: "Manufacturer, model name, body type and vehicle class." },
  { icon: Fuel, title: "Fuel & engine", copy: "Fuel type, cubic capacity, cylinders and fuel norms." },
  { icon: CalendarDays, title: "Registration", copy: "Registration date, year, ownership and vehicle age." },
  { icon: MapPin, title: "RTO & state", copy: "Registering authority, RTO code, city and state." },
  { icon: ClipboardCheck, title: "Registration status", copy: "Current record status, blacklist and hypothecation flags." },
  { icon: ShieldCheck, title: "Insurance", copy: "Insurer, policy validity and coverage status where available." },
  { icon: FileText, title: "Fitness & tax", copy: "Fitness validity, road tax status and PUC information." },
  { icon: Wrench, title: "Vehicle spec", copy: "Seats, colour, unladen weight and manufacturing month." },
];

const steps = [
  {
    title: "Type the number",
    copy: "Use the standard Indian format, like KA01AB1234. Spaces and hyphens are handled automatically.",
  },
  {
    title: "We verify the record",
    copy: "Your request is validated on our server and sent through the authorised lookup service. Credentials never touch the browser.",
  },
  {
    title: "Read the details",
    copy: "Get a clear, mobile-friendly record card with the full set of fields returned by the registry source.",
  },
];

const faqs = [
  {
    q: "Is AFT VEHICLE INFO really free?",
    a: "Yes. Vehicle lookup is free. There are no subscriptions, paid plans, premium reports or CAPTCHA walls. You only need a free email account to sign in, and a generous daily fair-use limit keeps the service available for normal visitors.",
  },
  {
    q: "Do I need to create an account?",
    a: "You need an email sign-in for vehicle lookups. Your account only stores your name and email for login, and a signed cookie keeps you signed in. Fair-use limits protect the lookup service.",
  },
  {
    q: "Where does the information come from?",
    a: "Results are supplied by the authorised vehicle information service configured on our server. We display the response as received and never invent or estimate vehicle details. If a field is unavailable, we say so instead of filling it in.",
  },
  {
    q: "Can I check challans or pay fines here?",
    a: "No. AFT VEHICLE INFO is focused only on registration information. Challan checking, challan history, fine amounts and payment services have been intentionally removed.",
  },
  {
    q: "Can some values still appear partially masked?",
    a: "Yes. The result card shows every field the source registry API returns, including chassis number, engine number and owner details. Some values may already be partially masked by the upstream source itself — we display exactly what it provides and never invent data.",
  },
  {
    q: "Does it work on my phone or tablet?",
    a: "Yes. The entire experience is responsive across Android phones, iPhones, iPads, Android tablets, laptops and desktops. Inputs are touch-friendly and the result cards reflow without horizontal scrolling.",
  },
];

export default function HomePage() {
  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": "https://aft-vehicle-info.vercel.app/#webpage",
    url: "https://aft-vehicle-info.vercel.app/",
    name: "AFT Vehicle Info | Vehicle Information & Automotive Platform",
    description:
      "Free Indian vehicle lookup. Check maker, model, fuel, RTO, registration date, insurance, PUC and compliance details.",
    isPartOf: { "@id": "https://aft-vehicle-info.vercel.app/#website" },
    about: { "@type": "Thing", name: "Indian vehicle registration lookup" },
    inLanguage: "en-IN",
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://aft-vehicle-info.vercel.app/",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([pageSchema, breadcrumbSchema]) }}
      />
      <section className="hero">
        <div className="container-wide">
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">Independent Indian vehicle lookup</p>
              <h1 className="display">
                Know the vehicle.
                <br />
                Not the <span className="accent">guesswork.</span>
              </h1>
              <p className="hero-lead">
                A clean, free way to read Indian vehicle registration details — maker, model,
                fuel, RTO, status and compliance. Email sign-in, no challans, no noise.
              </p>

              <div className="hero-badges">
                <span className="pill">
                  <span className="pill-dot" style={{ color: "var(--color-good)" }} />
                  100% free
                </span>
                <span className="pill">
                  <ShieldCheck size={13} />
                  Registry data
                </span>
                <span className="pill">
                  <Timer size={13} />
                  Fast, server-verified
                </span>
              </div>

              <HeroSearch />
            </div>

            <div className="hero-visual" aria-hidden="true">
              <div className="dossier">
                <div className="dossier-top">
                  <div>
                    <p className="dossier-kicker">Vehicle record · illustration</p>
                    <p className="dossier-title">Your RC, clarified.</p>
                  </div>
                  <span className="dossier-mark">
                    <BadgeCheck size={21} />
                  </span>
                </div>
                <div className="dossier-body">
                  <div className="dossier-number">
                    <span className="plate plate-small">XX 00 XX 0000</span>
                    <span className="pill pill-dark">
                      <ShieldCheck size={12} />
                      Live
                    </span>
                  </div>
                  <dl className="dossier-rows">
                    <div className="dossier-row">
                      <dt>Maker</dt>
                      <dd>Registry-sourced</dd>
                    </div>
                    <div className="dossier-row">
                      <dt>Registration</dt>
                      <dd>RTO &amp; state</dd>
                    </div>
                    <div className="dossier-row">
                      <dt>Compliance</dt>
                      <dd>Insurance · tax · PUC</dd>
                    </div>
                    <div className="dossier-row">
                      <dt>Private fields</dt>
                      <dd>Hidden by default</dd>
                    </div>
                  </dl>
                </div>
                <div className="dossier-foot">
                  <span>AFT VEHICLE INFO</span>
                  <span className="mono">SECURE LOOKUP / 01</span>
                </div>
                <span className="dossier-chip">
                  <Sparkles size={13} />
                  Just the details
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container-wide">
          <div className="feature-grid">
            {[
              {
                icon: Store,
                title: "No paywall",
                copy: "Every public feature stays free. No plans, credits or checkout.",
              },
              {
                icon: UserRoundCheck,
                title: "Email sign-in",
                copy: "Sign in with your email once, then run lookups. No payment or dashboard.",
              },
              {
                icon: ShieldCheck,
                title: "Full registry details",
                copy: "Chassis, engine and owner details exactly as the source registry returns them — nothing hidden.",
              },
              {
                icon: Smartphone,
                title: "Every screen",
                copy: "Built for phones, tablets, laptops and wide desktop displays.",
              },
            ].map(({ icon, title, copy }) => (
              <div className="field-card" key={title}>
                <FieldIcon icon={icon} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-wide">
          <Reveal>
            <div className="section-head">
              <p className="eyebrow">What you can read</p>
              <h2 className="display">One number, a complete vehicle picture.</h2>
              <p>
                Every card is built from the registry response — nothing padded, nothing invented.
                Fields that the provider does not return are left out rather than guessed.
              </p>
            </div>
          </Reveal>

          <div className="feature-grid">
            {recordFields.map(({ icon, title, copy }, index) => (
              <Reveal key={title} delay={(index % 4) * 55}>
                <div className="field-card" style={{ height: "100%" }}>
                  <FieldIcon icon={icon} />
                  <div>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-wide">
          <Reveal>
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2 className="display">Three steps. No detours.</h2>
            </div>
          </Reveal>

          <div className="steps">
            {steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 70}>
                <div className="step" style={{ height: "100%" }}>
                  <span className="step-number">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-wide">
          <div className="split">
            <Reveal>
              <div>
                <p className="eyebrow">Privacy &amp; security</p>
                <h2 className="display" style={{ fontSize: "clamp(2rem, 5vw, 3rem)" }}>
                  Protected quietly, so lookups stay simple.
                </h2>
                <p style={{ marginTop: 15, fontSize: 14, lineHeight: 1.75, color: "var(--color-muted)" }}>
                  We do not use CAPTCHA, ad trackers or invasive fingerprinting. Protection happens
                  on the server: signed sessions, request validation, rate limits and strict
                  response handling.
                </p>

                <div className="security-list">
                  {[
                    ["Signed 30-day sessions", "A secure HttpOnly cookie identifies a browser session. It is never tied permanently to one IP, because mobile networks change."],
                    ["Server-held API credentials", "The upstream key is read only on the server and is never included in page source or client bundles."],
                    ["Request tokens & replay checks", "Short-lived tokens are issued for each lookup and consumed once."],
                    ["Measured fair-use limits", "Per-session and per-network limits protect capacity while keeping normal browsing comfortable."],
                    ["Validated responses", "Every field shown comes straight from the registry source, including chassis, engine and owner details where the source provides them."],
                  ].map(([title, copy]) => (
                    <div className="security-item" key={title}>
                      <span className="security-check">
                        <Check size={13} strokeWidth={3} />
                      </span>
                      <div>
                        <strong>{title}</strong>
                        <p>{copy}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delay={90}>
              <div>
                <blockquote className="quote">
                  <p>
                    A vehicle record should answer a question — without turning the person behind
                    it into the product.
                  </p>
                  <footer>
                    <span className="avatar">A</span>
                    ANSH AFT · Founder
                  </footer>
                </blockquote>

                <div className="card" style={{ marginTop: 12, padding: 22 }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <span className="field-icon" aria-hidden="true">
                      <KeyRound size={17} />
                    </span>
                    <div>
                      <h3 style={{ fontSize: 14, fontWeight: 800 }}>No admin dashboard</h3>
                      <p style={{ marginTop: 5, fontSize: 12.5, lineHeight: 1.65, color: "var(--color-muted)" }}>
                        There is no public administrator panel, no admin login and no management
                        surface on this website. Security configuration lives on the server.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ marginTop: 12, padding: 22 }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <span className="field-icon" aria-hidden="true">
                      <MapPin size={17} />
                    </span>
                    <div>
                      <h3 style={{ fontSize: 14, fontWeight: 800 }}>Vehicle lookup only</h3>
                      <p style={{ marginTop: 5, fontSize: 12.5, lineHeight: 1.65, color: "var(--color-muted)" }}>
                        No challan checks, challan history, fine amounts or payment flows. This
                        platform is intentionally scoped to registration information.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-wide">
          <div className="split" style={{ alignItems: "start" }}>
            <Reveal>
              <div className="section-head">
                <p className="eyebrow">Questions</p>
                <h2 className="display">Before you look up.</h2>
                <p>
                  A few straight answers about access, data and what this platform does — and does
                  not — do.
                </p>
                <Link href="/about" className="btn btn-ghost" style={{ marginTop: 22 }}>
                  <GithubIcon size={16} />
                  More about AFT
                  <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className="faq">
                {faqs.map((item) => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section" id="founder">
        <div className="container-wide">
          <Reveal>
            <div className="founder-panel">
              <div className="founder-identity">
                <span className="founder-avatar" aria-hidden="true">
                  A
                </span>
                <div>
                  <p className="eyebrow">Founder</p>
                  <h2 className="founder-name">ANSH AFT</h2>
                  <p className="founder-role">Builder · Independent developer</p>
                </div>
              </div>

              <div className="founder-copy">
                <p>
                  AFT VEHICLE INFO is designed, built and operated by ANSH AFT — an independent
                  developer focused on privacy-first tools that do one job well. No dashboards, no
                  upsells, no data trading: just a fast, honest vehicle lookup.
                </p>
                <div className="founder-links">
                  <a
                    href="https://anshaftofficial.github.io/"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-primary btn-sm"
                  >
                    <GithubIcon size={15} />
                    Visit GitHub
                    <ArrowRight size={14} />
                  </a>
                  <span className="founder-chip">
                    <Sparkles size={12} />
                    Founded by ANSH AFT
                  </span>
                  <span className="founder-chip">
                    <ShieldCheck size={12} />
                    Privacy-first by design
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container-wide">
          <div className="cta-band">
            <div>
              <h2 className="display">Ready when you are.</h2>
              <p>
                Sign in with email, run a free vehicle lookup now, and skip the CAPTCHA and challan
                detour — just the registration details you came for.
              </p>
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

      <section className="section-tight" style={{ paddingBottom: 34 }}>
        <div className="container-wide">
          <div
            className="card"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              padding: "20px 22px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <span className="field-icon" aria-hidden="true">
                <LockKeyhole size={17} />
              </span>
              <div>
                <p style={{ fontSize: 13, fontWeight: 800 }}>Independent by design</p>
                <p style={{ marginTop: 3, fontSize: 11.5, color: "var(--color-muted)" }}>
                  Founded by ANSH AFT · Not a government service
                </p>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span className="pill">
                <Gauge size={13} />
                1,000 lookups / day fair use
              </span>
              <span className="pill">
                <ShieldCheck size={13} />
                No CAPTCHA
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
