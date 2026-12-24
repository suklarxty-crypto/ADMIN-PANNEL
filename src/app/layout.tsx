import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/primitives";
import { PLATFORM_NAME, PLATFORM_TAGLINE, siteUrl } from "@/lib/brand";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${PLATFORM_NAME} — API Management Platform`,
    template: `%s · ${PLATFORM_NAME}`,
  },
  description: PLATFORM_TAGLINE,
  applicationName: PLATFORM_NAME,
  keywords: [
    "ANSH AFT",
    "API panel",
    "API management platform",
    "API gateway",
    "API marketplace",
    "API keys",
    "API subscriptions",
    "developer APIs",
    "India API platform",
  ],
  authors: [{ name: PLATFORM_NAME }],
  creator: PLATFORM_NAME,
  publisher: PLATFORM_NAME,
  category: "technology",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: PLATFORM_NAME,
    title: `${PLATFORM_NAME} — API Management Platform`,
    description: PLATFORM_TAGLINE,
  },
  twitter: {
    card: "summary_large_image",
    title: `${PLATFORM_NAME} — API Management Platform`,
    description: PLATFORM_TAGLINE,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: "#050507",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <TooltipProvider>
          {children}
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  "!bg-[var(--color-surface-2)] !border-[var(--color-border-strong)] !text-[var(--color-foreground)]",
                description: "!text-[var(--color-muted)]",
              },
            }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
