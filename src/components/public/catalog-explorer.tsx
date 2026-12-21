"use client";

import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ApiCard, type PublicApiCardData } from "./api-card";
import { Input } from "@/components/ui/input";

const SORTS = [
  { value: "popular", label: "Most popular" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "quota", label: "Highest quota" },
  { value: "name", label: "Name (A–Z)" },
];

export function CatalogExplorer({
  apis,
  categories,
  signedIn = false,
}: {
  apis: PublicApiCardData[];
  categories: { category: string; count: number }[];
  signedIn?: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [sort, setSort] = React.useState("popular");
  const [maxPrice, setMaxPrice] = React.useState<number | null>(null);

  const prices = React.useMemo(
    () => apis.map((api) => api.startingPrice / 100).sort((a, b) => a - b),
    [apis],
  );
  const priceCap = prices.length ? Math.ceil(prices[prices.length - 1]) : 0;

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = apis.filter((api) => {
      const matchesTerm =
        !term ||
        api.name.toLowerCase().includes(term) ||
        api.description.toLowerCase().includes(term) ||
        api.category.toLowerCase().includes(term) ||
        api.features.some((feature) => feature.toLowerCase().includes(term));
      const matchesCategory = category === "all" || api.category === category;
      const matchesPrice = maxPrice === null || api.startingPrice / 100 <= maxPrice;
      return matchesTerm && matchesCategory && matchesPrice;
    });

    return [...result].sort((a, b) => {
      if (sort === "price_low") return a.startingPrice - b.startingPrice;
      if (sort === "price_high") return b.startingPrice - a.startingPrice;
      if (sort === "quota") return b.monthlyQuota - a.monthlyQuota;
      if (sort === "name") return a.name.localeCompare(b.name);
      return b.monthlyQuota - a.monthlyQuota;
    });
  }, [apis, search, category, sort, maxPrice]);

  const hasFilters = search !== "" || category !== "all" || maxPrice !== null;

  return (
    <div>
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search APIs by name, category or feature…"
              className="pl-9"
              aria-label="Search APIs"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Sort</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-10 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 text-xs text-[var(--color-foreground)] outline-none focus:border-[var(--color-primary)]"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            {priceCap > 0 ? (
              <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
                Max ${maxPrice ?? priceCap}
                <input
                  type="range"
                  min={0}
                  max={priceCap}
                  step={1}
                  value={maxPrice ?? priceCap}
                  onChange={(event) =>
                    setMaxPrice(
                      Number(event.target.value) >= priceCap
                        ? null
                        : Number(event.target.value),
                    )
                  }
                  className="h-1 w-32 cursor-pointer appearance-none rounded-full bg-[var(--color-surface-3)] accent-[var(--color-primary)]"
                  aria-label="Maximum starting price"
                />
              </label>
            ) : null}

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setMaxPrice(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-[var(--color-subtle)] hover:text-[var(--color-foreground)]"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <CategoryChip
            label="All APIs"
            active={category === "all"}
            onClick={() => setCategory("all")}
          />
          {categories.map((item) => (
            <CategoryChip
              key={item.category}
              label={`${item.category} (${item.count})`}
              active={category === item.category}
              onClick={() => setCategory(item.category)}
            />
          ))}
        </div>
      </div>

      <p className="mt-5 text-xs text-[var(--color-subtle)]">
        Showing {filtered.length} of {apis.length} APIs
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-12 text-center">
          <p className="text-sm font-medium">No APIs match your filters</p>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Try a different search term or clear the filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((api, index) => (
            <ApiCard key={api.id} api={api} index={index} signedIn={signedIn} />
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[11px] transition-all duration-200 ${
        active
          ? "border-[var(--color-primary)] bg-[rgba(59,130,246,0.14)] text-[var(--color-foreground)]"
          : "border-[var(--color-border-strong)] text-[var(--color-muted)] hover:border-[var(--color-primary)]/60 hover:text-[var(--color-foreground)]"
      }`}
    >
      {label}
    </button>
  );
}
