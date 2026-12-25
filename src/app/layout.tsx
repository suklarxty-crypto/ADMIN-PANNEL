import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AFT VEHICLE INFO — Free Indian Vehicle Lookup",
    template: "%s · AFT VEHICLE INFO",
  },
  description:
    "Look up Indian vehicle registration details for free. Manufacturer, model, fuel type, RTO, registration date, status and compliance information — email sign-in, no CAPTCHA.",
  applicationName: "AFT VEHICLE INFO",
  authors: [{ name: "ANSH AFT", url: "https://github.com/anshaftofficial/anshaftofficial" }],
  creator: "ANSH AFT",
  keywords: [
    "vehicle info",
    "vehicle registration lookup",
    "Indian vehicle details",
    "RC lookup",
    "RTO details",
    "AFT Vehicle Info",
  ],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "AFT VEHICLE INFO — Free Indian Vehicle Lookup",
    description:
      "Read verified Indian vehicle registration details for free. Independent, privacy-first and built by ANSH AFT.",
    type: "website",
    siteName: "AFT VEHICLE INFO",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "AFT VEHICLE INFO",
    description: "Free, independent Indian vehicle registration lookup by ANSH AFT.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#f5f2e9",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="site-shell">
        <SiteHeader />
        <main className="site-main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
