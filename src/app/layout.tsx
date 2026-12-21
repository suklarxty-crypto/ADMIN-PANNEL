import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/primitives";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ANSH AFT API PANNEL — API Management Platform",
    template: "%s · ANSH AFT API PANNEL",
  },
  description:
    "Enterprise API management platform: unified gateway, API keys, subscriptions, credits and analytics.",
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
