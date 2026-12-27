import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AFT Vehicle Info | Vehicle Information & Automotive Platform",
    template: "%s | AFT Vehicle Info",
  },
  description:
    "AFT Vehicle Info is a free Indian vehicle lookup platform. Check RC details like maker, model, fuel, RTO, registration date, insurance, PUC and status.",
  applicationName: "AFT Vehicle Info",
  authors: [{ name: "ANSH AFT", url: "https://anshaftofficial.github.io/" }],
  creator: "ANSH AFT",
  publisher: "AFT Vehicle Info",
  category: "Automotive",
  keywords: [
    "AFT Vehicle Info",
    "vehicle info",
    "vehicle information",
    "vehicle registration lookup",
    "Indian vehicle details",
    "RC lookup",
    "RC status",
    "RTO details",
    "vehicle insurance details",
  ],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "AFT Vehicle Info | Vehicle Information & Automotive Platform",
    description:
      "Free Indian vehicle lookup. Check maker, model, fuel, RTO, registration date, insurance, PUC and compliance details in one clean record card.",
    type: "website",
    siteName: "AFT Vehicle Info",
    locale: "en_IN",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "AFT Vehicle Info | Vehicle Information & Automotive Platform",
    description:
      "Free Indian vehicle lookup. Check maker, model, fuel, RTO, insurance, PUC and compliance details.",
  },
  robots: { index: true, follow: true },
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "TWwPR9EHrFmkJAnSFB65E0GJTldFXG2swzGUfuqZenQ",
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://aft-vehicle-info.vercel.app/#organization",
  name: "AFT Vehicle Info",
  url: "https://aft-vehicle-info.vercel.app",
  logo: "https://aft-vehicle-info.vercel.app/favicon.svg",
  founder: {
    "@type": "Person",
    name: "ANSH AFT",
    url: "https://anshaftofficial.github.io/",
  },
  sameAs: ["https://anshaftofficial.github.io/"],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://aft-vehicle-info.vercel.app/#website",
  name: "AFT Vehicle Info",
  url: "https://aft-vehicle-info.vercel.app",
  description:
    "Free Indian vehicle registration lookup. Check maker, model, fuel, RTO, registration status and compliance details.",
  inLanguage: "en-IN",
  publisher: { "@id": "https://aft-vehicle-info.vercel.app/#organization" },
  potentialAction: {
    "@type": "SearchAction",
    target: "https://aft-vehicle-info.vercel.app/lookup?reg={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#05080d" },
    { media: "(prefers-color-scheme: light)", color: "#f2f7f2" },
  ],
  colorScheme: "dark light",
};

const themeScript = `(function(){try{var t=localStorage.getItem('aft-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark';}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="site-shell">
        <StructuredData data={[organizationSchema, websiteSchema]} />
        <div className="site-backdrop" aria-hidden="true">
          <span className="orb orb-1" />
          <span className="orb orb-2" />
          <span className="orb orb-3" />
        </div>
        <SiteHeader />
        <main className="site-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
