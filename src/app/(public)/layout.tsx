import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import {
  FOUNDER_ALTERNATE_NAMES,
  FOUNDER_NAME,
  GITHUB_PROFILE,
  MAIL_PROJECT,
  MAIL_PROJECT_NAME,
  PLATFORM_ALTERNATE_NAMES,
  PLATFORM_NAME,
  PLATFORM_TAGLINE,
  siteUrl,
} from "@/lib/brand";
import { getSetting } from "@/lib/settings";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const base = siteUrl();
  const supportEmail = await getSetting<string>("public.support_email", "");

  const organization = {
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: "ANSH AFT",
    alternateName: PLATFORM_ALTERNATE_NAMES,
    url: base,
    logo: `${base}/icon.png`,
    description: PLATFORM_TAGLINE,
    founder: { "@id": `${base}/#founder` },
    sameAs: [GITHUB_PROFILE],
    ...(supportEmail
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: supportEmail,
            url: `${base}/contact`,
          },
        }
      : {}),
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "Person",
        "@id": `${base}/#founder`,
        name: FOUNDER_NAME,
        alternateName: FOUNDER_ALTERNATE_NAMES,
        url: `${base}/about`,
        sameAs: [GITHUB_PROFILE],
        jobTitle: "Cyber Security Researcher",
        description: `Founder of ${PLATFORM_NAME}, focused on cyber security, web application security, bug bounty and OSINT.`,
        knowsAbout: [
          "Cyber Security",
          "Web Application Security",
          "Bug Bounty",
          "OSINT",
          "API Security",
        ],
      },
      {
        "@type": "Organization",
        "@id": `${MAIL_PROJECT}#organization`,
        name: MAIL_PROJECT_NAME,
        url: MAIL_PROJECT,
        founder: { "@id": `${base}/#founder` },
        sameAs: [GITHUB_PROFILE],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: PLATFORM_NAME,
        alternateName: PLATFORM_ALTERNATE_NAMES,
        description: PLATFORM_TAGLINE,
        inLanguage: "en",
        publisher: { "@id": `${base}/#organization` },
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-background)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
