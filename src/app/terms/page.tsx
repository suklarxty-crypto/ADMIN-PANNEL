import type { Metadata } from "next";
import Link from "next/link";

import { StructuredData } from "@/components/structured-data";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms of use for AFT Vehicle Info, an independent and free Indian vehicle registration lookup platform.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms & Conditions | AFT Vehicle Info",
    description:
      "Terms of use for AFT Vehicle Info, an independent and free Indian vehicle lookup platform.",
    type: "website",
    siteName: "AFT Vehicle Info",
    locale: "en_IN",
    url: "/terms",
  },
  twitter: {
    card: "summary",
    title: "Terms & Conditions | AFT Vehicle Info",
    description: "Terms of use for AFT Vehicle Info, a free Indian vehicle lookup platform.",
  },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: "https://aft-vehicle-info.vercel.app/terms",
      name: "Terms & Conditions",
      description: "Terms of use for AFT Vehicle Info, an independent free Indian vehicle lookup platform.",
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
          name: "Terms & Conditions",
          item: "https://aft-vehicle-info.vercel.app/terms",
        },
      ],
    },
  ];

  return (
    <>
      <StructuredData data={schema} />
      <div className="prose-page">
      <div className="container-narrow">
        <article className="prose">
          <p className="eyebrow">Legal</p>
          <h1 className="display" style={{ marginTop: 14 }}>
            Terms &amp; conditions
          </h1>
          <p className="updated">Last updated: 1 January 2026</p>

          <p>
            These terms govern your use of AFT VEHICLE INFO (the “service”), an independent vehicle
            information lookup platform founded by ANSH AFT. By using the service you agree to these
            terms.
          </p>

          <h2>1. The service</h2>
          <p>
            The service allows users to look up registration details of Indian vehicles through an
            authorised information provider. Vehicle lookup requires a free account created with
            your email address. An account is provided free of charge. Only vehicle registration
            information is offered. Challan checking, challan history, fine information and payment
            services are not part of the service.
          </p>

          <h2>2. Free access</h2>
          <p>
            There are no subscriptions, premium plans, paid memberships, paid reports or payment
            gateways. All public features are available without payment. A fair-use limit protects
            capacity and may change without notice.
          </p>

          <h2>3. No government affiliation</h2>
          <p>
            AFT VEHICLE INFO is not affiliated with, endorsed by or operated by the Government of
            India, the Ministry of Road Transport and Highways, Vahan, Parivahan or any regional
            transport office. It is an independent service. Nothing on this website should be read
            as an official government record or certificate.
          </p>

          <h2>4. Accuracy</h2>
          <p>
            Results depend on the response of the vehicle information provider and may be incomplete,
            delayed or incorrect. Fields that are unavailable are shown as not returned; we do not
            invent, estimate or backfill data. You should verify important information with the
            relevant official authority before relying on it.
          </p>

          <h2>5. Acceptable use</h2>
          <ul>
            <li>Do not use the service for unlawful purposes or to harass any person.</li>
            <li>Do not attempt to scrape, bulk-extract, mirror or resell lookup data.</li>
            <li>Do not bypass rate limits, request tokens, sessions or other security controls.</li>
            <li>Do not probe, overload or interfere with the service or its infrastructure.</li>
            <li>Do not use automated tools to generate excessive requests.</li>
          </ul>
          <p>
            Access may be temporarily limited when abnormal or abusive traffic is detected. The
            service aims to avoid permanent blocks and to keep normal mobile and residential users
            unaffected.
          </p>

          <h2>6. Privacy</h2>
          <p>
            The service uses an essential authentication cookie for your account and a signed
            lookup session cookie for temporary request controls. Results show the fields returned by
            the source registry API, which may include chassis number, engine number and owner
            details; some values may already be masked by the upstream source.
            Aadhaar numbers are not collected or displayed. Details are described in the{" "}
            <Link href="/privacy">Privacy policy</Link>.
          </p>

          <h2>7. Availability</h2>
          <p>
            The service is provided on an “as is” and “as available” basis. It may be changed,
            suspended or discontinued at any time, including when an upstream provider is
            unavailable or a quota is reached. No guarantee of uptime or continuous availability is
            made.
          </p>

          <h2>8. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, AFT VEHICLE INFO and its founder are not liable
            for any indirect, incidental, special or consequential loss arising from the use of, or
            inability to use, the service or from reliance on any result. Nothing in these terms
            excludes liability that cannot be excluded by law.
          </p>

          <h2>9. Intellectual property</h2>
          <p>
            The AFT VEHICLE INFO name, visual identity, interface and original content belong to the
            project. You may not copy the branding or present the service as your own. Vehicle data
            belongs to its respective source and is displayed for informational use.
          </p>

          <h2>10. Changes</h2>
          <p>
            These terms may be updated from time to time. Continued use after an update means you
            accept the revised terms. The current version is always available on this page.
          </p>

          <h2>11. Governing law</h2>
          <p>
            These terms are governed by the laws of India. Any dispute is subject to the jurisdiction
            of the competent courts in India.
          </p>

          <h2>12. Contact</h2>
          <p>
            For questions about these terms, visit:{" "}
            <a
              href="https://anshaftofficial.github.io/"
              target="_blank"
              rel="noreferrer noopener"
            >
              anshaftofficial.github.io
            </a>
            .
          </p>
        </article>
      </div>
    </div>
    </>
  );
}
