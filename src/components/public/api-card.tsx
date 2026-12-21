"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Gauge, Layers, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatNumber } from "@/lib/utils";

export type PublicApiCardData = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  features: string[];
  startingPrice: number;
  currency: string;
  creditCost: number;
  rateLimitPerMinute: number;
  monthlyQuota: number;
  plans: {
    id: string;
    name: string;
    slug: string;
    amount: number;
    requestQuota: number;
    isPopular: boolean;
  }[];
};

export function ApiCard({
  api,
  index = 0,
  signedIn = false,
}: {
  api: PublicApiCardData;
  index?: number;
  signedIn?: boolean;
}) {
  const reduce = useReducedMotion();
  const accessHref = signedIn
    ? `/dashboard/checkout?api=${api.slug}`
    : `/login?next=${encodeURIComponent(`/dashboard/checkout?api=${api.slug}`)}`;

  return (
    <motion.article
      initial={reduce ? undefined : { opacity: 0, y: 22 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.06, 0.4),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[0_24px_60px_-30px_rgba(59,130,246,0.55)]"
    >
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-40 bg-[radial-gradient(ellipse,rgba(59,130,246,0.18),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--color-muted)]">
            {api.category}
          </span>
          <h3 className="mt-3 text-base font-semibold tracking-tight">
            {api.name}
          </h3>
        </div>
        <span className="font-mono text-[10px] text-[var(--color-subtle)]">
          GET /api/v1/{api.slug}
        </span>
      </div>

      <p className="relative mt-3 line-clamp-3 text-xs leading-relaxed text-[var(--color-muted)]">
        {api.description}
      </p>

      {api.features.length > 0 ? (
        <ul className="relative mt-4 space-y-1.5">
          {api.features.slice(0, 3).map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2 text-[11px] text-[var(--color-muted)]"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--color-primary)]" />
              {feature}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--color-border)] pt-4 text-[10.5px] text-[var(--color-subtle)]">
        <span className="inline-flex items-center gap-1">
          <Gauge className="h-3 w-3" />
          {api.rateLimitPerMinute}/min
        </span>
        <span className="inline-flex items-center gap-1">
          <Layers className="h-3 w-3" />
          {formatNumber(api.monthlyQuota)}/mo
        </span>
        <span className="inline-flex items-center gap-1">
          <Zap className="h-3 w-3" />
          {api.creditCost} credit
        </span>
      </div>

      <div className="relative mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">
            Starting at
          </p>
          <p className="text-lg font-semibold tracking-tight">
            {formatCurrency(api.startingPrice / 100, api.currency)}
            <span className="ml-1 text-[11px] font-normal text-[var(--color-subtle)]">
              /month
            </span>
          </p>
        </div>
        <p className="text-[10px] text-[var(--color-subtle)]">
          {api.plans.length} plan{api.plans.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/api-catalog/${api.slug}`}>View Details</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href={accessHref}>Get API Access</Link>
        </Button>
      </div>
    </motion.article>
  );
}
