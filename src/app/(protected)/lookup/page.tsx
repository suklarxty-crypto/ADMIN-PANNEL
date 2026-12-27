import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, LoaderCircle } from "lucide-react";

import { LookupClient } from "@/components/lookup-client";

export const metadata: Metadata = {
  title: "Vehicle lookup",
  description:
    "Check Indian vehicle registration details for free. Enter a registration number to view maker, model, fuel, RTO, status and compliance information.",
  alternates: { canonical: "/lookup" },
  robots: { index: false, follow: true },
};

function LookupFallback() {
  return (
    <div className="state-card" style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <LoaderCircle size={17} className="spin" style={{ color: "var(--color-forest)" }} />
      <p style={{ margin: 0 }}>Preparing the secure lookup…</p>
    </div>
  );
}

export default function LookupPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container-wide">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={12} />
            <span>Vehicle lookup</span>
          </nav>
          <h1 className="display">Check a registration.</h1>
          <p className="lead">
            One number is all you need. We verify the format, protect the request and return a
            clean record card. Free, email sign-in required and limited only by a generous daily
            fair-use allowance.
          </p>
        </div>
      </section>

      <div className="container-wide">
        <Suspense fallback={<LookupFallback />}>
          <LookupClient />
        </Suspense>
      </div>
    </>
  );
}
