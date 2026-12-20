"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function PayOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  return (
    <Button
      size="sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const response = await fetch(`/api/customer/orders/${orderId}/pay`, {
            method: "POST",
          });
          const payload = await response.json();
          if (!response.ok) {
            throw new Error(payload?.error ?? "Could not complete the payment.");
          }
          toast.success("Payment completed.");
          router.refresh();
        } catch (caught) {
          toast.error(
            caught instanceof Error
              ? caught.message
              : "Could not complete the payment.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Processing…" : "Pay now"}
    </Button>
  );
}
