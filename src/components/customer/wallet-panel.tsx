"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import QRCode from "qrcode";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/shared";
import { formatDateTime, formatNumber } from "@/lib/utils";

export type WalletDepositRow = {
  id: string;
  amount: number;
  currency: string;
  utr: string;
  payerName: string | null;
  note: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  creditedAt: string | null;
};

export type WalletTransactionRow = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
};

const MAX_BYTES = 4 * 1024 * 1024;

function inr(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function WalletPanel({
  wallet,
  deposits,
  transactions,
  upi,
}: {
  wallet: { balance: number; lifetimeDeposited: number; lifetimeSpent: number };
  deposits: WalletDepositRow[];
  transactions: WalletTransactionRow[];
  upi: { payeeName: string; upiId: string; minAmount: number; maxAmount: number };
}) {
  const router = useRouter();
  const [amount, setAmount] = React.useState("");
  const [utr, setUtr] = React.useState("");
  const [payerName, setPayerName] = React.useState("");
  const [note, setNote] = React.useState("");
  const [screenshot, setScreenshot] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [qr, setQr] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const amountPaise = Math.round(Number(amount || "0") * 100);
  const amountValid =
    Number.isFinite(amountPaise) &&
    amountPaise >= upi.minAmount &&
    amountPaise <= upi.maxAmount;

  React.useEffect(() => {
    const value = amountValid ? amountPaise / 100 : undefined;
    const uri = `upi://pay?pa=${encodeURIComponent(upi.upiId)}&pn=${encodeURIComponent(
      upi.payeeName,
    )}&cu=INR${value ? `&am=${value}` : ""}&tn=${encodeURIComponent(
      "Wallet top-up",
    )}`;
    QRCode.toDataURL(uri, { width: 240, margin: 1 })
      .then(setQr)
      .catch(() => setQr(null));
  }, [amountValid, amountPaise, upi.payeeName, upi.upiId]);

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError("The screenshot must be a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The screenshot must be smaller than 4 MB.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Could not read the file."));
      reader.readAsDataURL(file);
    });
    setScreenshot(dataUrl);
    setError(null);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!amountValid) {
      setError(
        `Enter an amount between ${inr(upi.minAmount)} and ${inr(upi.maxAmount)}.`,
      );
      return;
    }
    if (utr.trim().length < 6) {
      setError("Enter the UPI transaction reference (UTR) — at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/customer/wallet/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountPaise,
          utr: utr.trim(),
          payerName: payerName.trim() || null,
          note: note.trim() || null,
          screenshot,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "The deposit could not be submitted.");
      }
      toast.success("Deposit submitted. An admin will verify it shortly.");
      setAmount("");
      setUtr("");
      setPayerName("");
      setNote("");
      setScreenshot(null);
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "The deposit could not be submitted.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function copyUpi() {
    navigator.clipboard
      .writeText(upi.upiId)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => toast.error("Copy failed — select the UPI ID manually."));
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Wallet balance"
          value={inr(wallet.balance)}
          hint="Available for API purchases"
          icon={<Wallet className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          label="Lifetime deposited"
          value={inr(wallet.lifetimeDeposited)}
          hint="Approved UPI top-ups"
          icon={<ArrowDownLeft className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Lifetime spent"
          value={inr(wallet.lifetimeSpent)}
          hint="Wallet-funded purchases"
          icon={<ArrowUpRight className="h-5 w-5" />}
          tone="info"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Add money by UPI</CardTitle>
              <CardDescription className="mt-1">
                Transfer the exact amount, then submit the UTR below. Deposits are
                credited after an admin verifies the payment.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qr}
                  alt="UPI payment QR code"
                  width={176}
                  height={176}
                  loading="lazy"
                  decoding="async"
                  className="h-44 w-44 rounded-lg bg-white p-2"
                />
              ) : (
                <div className="h-44 w-44 animate-pulse rounded-lg bg-[var(--color-surface-3)]" />
              )}
              <div className="text-center">
                <p className="text-xs text-[var(--color-subtle)]">Pay to</p>
                <p className="mt-0.5 text-sm font-semibold">{upi.payeeName}</p>
                <button
                  type="button"
                  onClick={copyUpi}
                  className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-primary)] hover:underline"
                >
                  {upi.upiId}
                  {copied ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-[var(--color-subtle)]">
                Minimum {inr(upi.minAmount)} · Maximum {inr(upi.maxAmount)}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label htmlFor="deposit-amount">Amount (INR)</Label>
                <Input
                  id="deposit-amount"
                  type="number"
                  min={upi.minAmount / 100}
                  max={upi.maxAmount / 100}
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="500"
                  required
                />
              </div>
              <div>
                <Label htmlFor="deposit-utr">UTR / transaction reference</Label>
                <Input
                  id="deposit-utr"
                  value={utr}
                  onChange={(event) => setUtr(event.target.value)}
                  placeholder="12-digit UTR from your UPI app"
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <Label htmlFor="deposit-payer">Payer name (optional)</Label>
                <Input
                  id="deposit-payer"
                  value={payerName}
                  onChange={(event) => setPayerName(event.target.value)}
                  maxLength={120}
                  placeholder="Name on the UPI account"
                />
              </div>
              <div>
                <Label htmlFor="deposit-note">Note (optional)</Label>
                <Textarea
                  id="deposit-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={500}
                  placeholder="Anything the reviewer should know"
                />
              </div>
              <div>
                <Label htmlFor="deposit-file">Payment screenshot (optional)</Label>
                <label
                  htmlFor="deposit-file"
                  className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 text-xs text-[var(--color-muted)] hover:border-[var(--color-primary)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {screenshot ? "Screenshot attached" : "Attach PNG, JPEG or WebP (max 4 MB)"}
                </label>
                <input
                  id="deposit-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={onFileChange}
                />
              </div>

              {error ? (
                <p className="text-xs text-[var(--color-danger)]">{error}</p>
              ) : null}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? "Submitting…" : "Submit deposit for review"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Deposit requests</CardTitle>
              <CardDescription>Pending and reviewed UPI deposits.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {deposits.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--color-muted)]">
                  No deposits yet.
                </p>
              ) : (
                deposits.map((deposit) => (
                  <DepositRow key={deposit.id} deposit={deposit} />
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Wallet activity</CardTitle>
              <CardDescription>Every credit and debit on your wallet.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {transactions.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--color-muted)]">
                  No wallet activity yet.
                </p>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{tx.description}</p>
                      <p className="text-[10px] text-[var(--color-subtle)]">
                        {formatDateTime(tx.createdAt)} · {tx.type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={
                          tx.amount >= 0
                            ? "text-xs font-semibold text-[var(--color-success)]"
                            : "text-xs font-semibold text-[var(--color-danger)]"
                        }
                      >
                        {tx.amount >= 0 ? "+" : "−"}
                        {inr(Math.abs(tx.amount))}
                      </p>
                      <p className="text-[10px] text-[var(--color-subtle)]">
                        Balance {inr(tx.balanceAfter)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DepositRow({ deposit }: { deposit: WalletDepositRow }) {
  const status = deposit.status.toLowerCase();
  const icon =
    status === "approved" ? (
      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
    ) : status === "rejected" ? (
      <XCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />
    ) : (
      <Clock className="h-3.5 w-3.5 text-[var(--color-warning)]" />
    );

  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">
              {inr(deposit.amount)} · UTR {deposit.utr}
            </p>
            <p className="text-[10px] text-[var(--color-subtle)]">
              {formatDateTime(deposit.createdAt)}
            </p>
          </div>
        </div>
        <span
          className={
            status === "approved"
              ? "rounded-full bg-[rgba(34,197,94,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-success)]"
              : status === "rejected"
                ? "rounded-full bg-[rgba(239,68,68,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-danger)]"
                : "rounded-full bg-[rgba(245,158,11,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-warning)]"
          }
        >
          {deposit.status}
        </span>
      </div>
      {deposit.adminNote ? (
        <p className="mt-1.5 text-[10.5px] text-[var(--color-muted)]">
          Admin note: {deposit.adminNote}
        </p>
      ) : null}
      {deposit.creditedAt ? (
        <p className="mt-1 text-[10px] text-[var(--color-subtle)]">
          Credited {formatDateTime(deposit.creditedAt)} · +
          {formatNumber(deposit.amount / 100)} INR
        </p>
      ) : null}
    </div>
  );
}
