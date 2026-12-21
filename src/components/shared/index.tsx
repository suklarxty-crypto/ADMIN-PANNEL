import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";

export {
  ActionMenu,
  ConfirmDialog,
  CopyButton,
  ExportButton,
  FilterDropdown,
  Pagination,
  SearchInput,
  type FilterOption,
} from "./client";

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--color-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  hint,
  tone = "primary",
  footer,
}: {
  label: string;
  value: React.ReactNode;
  delta?: number | null;
  icon?: React.ReactNode;
  hint?: string;
  tone?: "primary" | "success" | "warning" | "danger" | "info";
  footer?: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    primary: "text-[var(--color-primary)] bg-[rgba(59,130,246,0.12)]",
    success: "text-[var(--color-success)] bg-[rgba(34,197,94,0.12)]",
    warning: "text-[var(--color-warning)] bg-[rgba(245,158,11,0.12)]",
    danger: "text-[var(--color-danger)] bg-[rgba(239,68,68,0.12)]",
    info: "text-[var(--color-info)] bg-[rgba(56,189,248,0.12)]",
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(59,130,246,0.4)] to-transparent" />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--color-subtle)]">
              {label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-[var(--color-foreground)]">
              {value}
            </p>
          </div>
          {icon ? (
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                tones[tone],
              )}
            >
              {icon}
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs">
          {typeof delta === "number" && Number.isFinite(delta) ? (
            <span
              className={cn(
                "font-medium",
                delta >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-danger)]",
              )}
            >
              {delta >= 0 ? "+" : ""}
              {delta.toFixed(1)}%
            </span>
          ) : null}
          {hint ? <span className="text-[var(--color-subtle)]">{hint}</span> : null}
        </div>
        {footer}
      </CardContent>
    </Card>
  );
}

export function ChartCard({
  title,
  description,
  action,
  children,
  className,
  height = 300,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  height?: number;
}) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? (
            <CardDescription className="mt-1">{description}</CardDescription>
          ) : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex-1" style={{ minHeight: height }}>
        {children}
      </CardContent>
    </Card>
  );
}

export function TableEmptyState({
  title,
  description,
  icon,
  action,
  colSpan,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        <EmptyState
          title={title}
          description={description}
          icon={icon}
          action={action}
          className="m-4 border-none bg-transparent"
        />
      </td>
    </tr>
  );
}
