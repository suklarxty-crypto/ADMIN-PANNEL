import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { PLATFORM_NAME, PLATFORM_TAGLINE, siteUrl } from "@/lib/brand";

const GITHUB_PROFILE = "https://github.com/anshaftofficial";
const MAIL_PROJECT = "https://ansh-aft-mail.netlify.app/";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: PLATFORM_NAME,
        url: base,
        logo: `${base}/icon.svg`,
        description: PLATFORM_TAGLINE,
        founder: { "@id": `${base}/#founder` },
        sameAs: [GITHUB_PROFILE],
      },
      {
        "@type": "Person",
        "@id": `${base}/#founder`,
        name: "Ansh Aft",
        alternateName: ["ANSH AFT", "Ansh Tiwari"],
        url: GITHUB_PROFILE,
        sameAs: [GITHUB_PROFILE, MAIL_PROJECT],
        jobTitle: "Cyber Security Researcher",
        knowsAbout: [
          "Cyber Security",
          "Penetration Testing",
          "Bug Bounty",
          "OSINT",
          "Web Application Security",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: PLATFORM_NAME,
        description: PLATFORM_TAGLINE,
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
