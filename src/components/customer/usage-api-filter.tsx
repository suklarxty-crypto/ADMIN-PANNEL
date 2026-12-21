"use client";

import { useRouter } from "next/navigation";

export function UsageApiFilter({
  apis,
  current,
  days,
}: {
  apis: { slug: string; name: string }[];
  current: string;
  days: number;
}) {
  const router = useRouter();
  return (
    <select
      value={current}
      onChange={(event) => {
        const slug = event.target.value;
        router.push(`/dashboard/usage?range=${days}&api=${slug}`);
      }}
      className="h-8 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-2 text-[11px] text-[var(--color-foreground)] outline-none focus:border-[var(--color-primary)]"
      aria-label="Filter by API"
    >
      <option value="all">All APIs</option>
      {apis.map((api) => (
        <option key={api.slug} value={api.slug}>
          {api.name}
        </option>
      ))}
    </select>
  );
}
