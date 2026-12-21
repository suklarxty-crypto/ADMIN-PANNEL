"use client";

import * as React from "react";
import Link from "next/link";
import { FileText, Receipt } from "lucide-react";
import { PageHeader, SearchInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PayOrderButton } from "@/components/customer/pay-order-button";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export type OrderRow = {
  id: string;
  orderNumber: string;
  productName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  notes: string | null;
  createdAt: string;
};

type Notes = {
  originalAmount?: number;
  discount?: number;
  couponCode?: string | null;
  billingInterval?: string;
  durationDays?: number;
};

function parseNotes(notes: string | null): Notes {
  if (!notes) return {};
  try {
    return JSON.parse(notes) as Notes;
  } catch {
    return {};
  }
}

const RANGES = [
  { label: "All time", value: "all" },
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
  { label: "Last 365 days", value: "365" },
];

export function OrdersView({ rows }: { rows: OrderRow[] }) {
  const [search, setSearch] = React.useState("");
  const [range, setRange] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [selected, setSelected] = React.useState<OrderRow | null>(null);

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    const cutoff =
      range === "all" ? null : Date.now() - Number(range) * 86_400_000;
    return rows.filter((row) => {
      if (cutoff && new Date(row.createdAt).getTime() < cutoff) return false;
      if (status !== "all" && row.paymentStatus !== status) return false;
      if (!term) return true;
      return (
        row.orderNumber.toLowerCase().includes(term) ||
        row.productName.toLowerCase().includes(term)
      );
    });
  }, [rows, search, range, status]);

  const total = filtered.reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        description="Every purchase you have made and its settlement status."
        actions={
          <Link
            href="/dashboard/marketplace"
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            Browse plans
          </Link>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Label htmlFor="orders-search" className="text-[11px]">
              Search
            </Label>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Order number or product…"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="orders-range" className="text-[11px]">
              Date range
            </Label>
            <select
              id="orders-range"
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 text-xs lg:w-40"
            >
              {RANGES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="orders-status" className="text-[11px]">
              Status
            </Label>
            <select
              id="orders-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 text-xs lg:w-36"
            >
              <option value="all">All</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3">
            <p className="text-xs text-[var(--color-muted)]">
              {filtered.length} order{filtered.length === 1 ? "" : "s"}
              {filtered.length > 0 ? (
                <>
                  {" · total "}
                  <span className="font-medium tabular-nums text-[var(--color-foreground)]">
                    {formatCurrency(total / 100, filtered[0]?.currency ?? "USD")}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          {filtered.length === 0 ? (
            <EmptyState
              title={rows.length === 0 ? "No orders yet" : "No matching orders"}
              description={
                rows.length === 0
                  ? "Purchase a plan or request access to an API to see it here."
                  : "Adjust the search, date range or status filter."
              }
              icon={<Receipt className="h-5 w-5" />}
              className="border-none bg-transparent"
              action={
                rows.length === 0 ? (
                  <Link
                    href="/dashboard/marketplace"
                    className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    View plans
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {filtered.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium">
                        {order.orderNumber}
                      </span>
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted)]">
                      {order.productName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--color-subtle)]">
                      {formatDateTime(order.createdAt)} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(order.amount / 100, order.currency)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelected(order)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Invoice
                    </Button>
                    {order.paymentStatus === "pending" ? (
                      <PayOrderButton orderId={order.id} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(value) => !value && setSelected(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invoice {selected?.orderNumber}</DialogTitle>
            <DialogDescription>
              {selected ? formatDateTime(selected.createdAt) : null}
            </DialogDescription>
          </DialogHeader>
          {selected ? <InvoiceBody order={selected} /> : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
            {selected?.paymentStatus === "pending" ? (
              <PayOrderButton orderId={selected.id} />
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InvoiceBody({ order }: { order: OrderRow }) {
  const notes = parseNotes(order.notes);
  const original = notes.originalAmount ?? order.amount;
  const discount = notes.discount ?? 0;

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-lg border border-[var(--color-border)] p-4">
        <p className="text-sm font-semibold">{order.productName}</p>
        <p className="mt-1 font-mono text-[11px] text-[var(--color-subtle)]">
          {order.orderNumber}
        </p>
      </div>

      <dl className="space-y-2">
        <div className="flex items-center justify-between">
          <dt className="text-[var(--color-muted)]">Original amount</dt>
          <dd className="tabular-nums">{formatCurrency(original / 100, order.currency)}</dd>
        </div>
        {discount > 0 ? (
          <div className="flex items-center justify-between">
            <dt className="text-[var(--color-muted)]">
              Discount{notes.couponCode ? ` (${notes.couponCode})` : ""}
            </dt>
            <dd className="tabular-nums text-[var(--color-success)]">
              −{formatCurrency(discount / 100, order.currency)}
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2">
          <dt className="font-medium">Total paid</dt>
          <dd className="text-sm font-semibold tabular-nums">
            {formatCurrency(order.amount / 100, order.currency)}
          </dd>
        </div>
      </dl>

      <dl className="space-y-2 text-[11px] text-[var(--color-subtle)]">
        <div className="flex items-center justify-between">
          <dt>Payment method</dt>
          <dd>{order.paymentMethod}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt>Billing interval</dt>
          <dd className="capitalize">{notes.billingInterval ?? "monthly"}</dd>
        </div>
        {notes.durationDays ? (
          <div className="flex items-center justify-between">
            <dt>Covered for</dt>
            <dd>{notes.durationDays} days</dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between">
          <dt>Order status</dt>
          <dd className="capitalize">{order.orderStatus}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt>Payment status</dt>
          <dd className="capitalize">{order.paymentStatus}</dd>
        </div>
      </dl>
    </div>
  );
}
