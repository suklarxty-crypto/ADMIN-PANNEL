import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5",
  {
    variants: {
      variant: {
        default:
          "border-[var(--color-border-strong)] bg-[var(--color-surface-3)] text-[var(--color-muted)]",
        success:
          "border-[rgba(34,197,94,0.25)] bg-[rgba(34,197,94,0.12)] text-[var(--color-success)]",
        warning:
          "border-[rgba(245,158,11,0.25)] bg-[rgba(245,158,11,0.12)] text-[var(--color-warning)]",
        danger:
          "border-[rgba(239,68,68,0.25)] bg-[rgba(239,68,68,0.12)] text-[var(--color-danger)]",
        info: "border-[rgba(56,189,248,0.25)] bg-[rgba(56,189,248,0.12)] text-[var(--color-info)]",
        primary:
          "border-[rgba(59,130,246,0.3)] bg-[rgba(59,130,246,0.12)] text-[#7dd3fc]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const statusMap: Record<
  string,
  { variant: NonNullable<BadgeProps["variant"]>; label: string }
> = {
  active: { variant: "success", label: "Active" },
  enabled: { variant: "success", label: "Enabled" },
  paid: { variant: "success", label: "Paid" },
  sent: { variant: "success", label: "Sent" },
  completed: { variant: "success", label: "Completed" },
  success: { variant: "success", label: "Success" },
  pending: { variant: "warning", label: "Pending" },
  queued: { variant: "warning", label: "Queued" },
  processing: { variant: "warning", label: "Processing" },
  logged: { variant: "info", label: "Logged" },
  inactive: { variant: "default", label: "Inactive" },
  disabled: { variant: "default", label: "Disabled" },
  revoked: { variant: "danger", label: "Revoked" },
  failed: { variant: "danger", label: "Failed" },
  cancelled: { variant: "danger", label: "Cancelled" },
  refunded: { variant: "danger", label: "Refunded" },
  error: { variant: "danger", label: "Error" },
  deprecated: { variant: "warning", label: "Deprecated" },
  open: { variant: "info", label: "Open" },
  resolved: { variant: "success", label: "Resolved" },
  closed: { variant: "default", label: "Closed" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  const key = (status ?? "unknown").toLowerCase();
  const config = statusMap[key] ?? { variant: "default" as const, label: status ?? "Unknown" };
  return (
    <Badge variant={config.variant} className={className}>
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 rounded-full bg-current",
          config.variant === "default" && "bg-[var(--color-subtle)]",
        )}
      />
      {config.label}
    </Badge>
  );
}

export { badgeVariants };
