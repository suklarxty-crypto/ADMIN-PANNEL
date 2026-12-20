"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * Creates a sandbox order for the signed-in customer. The real checkout is
 * handled by the payment provider; this records the intent so the order
 * appears in both the customer and admin areas.
 */
export function PurchaseButton({
  apiId,
  apiName,
  planId,
  planName,
  billingInterval = "monthly",
  label,
}: {
  apiId?: string;
  apiName?: string;
  planId?: string;
  planName?: string;
  billingInterval?: "monthly" | "annual";
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const response = await fetch("/api/customer/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              planId
                ? { planId, billingInterval }
                : { apiId, apiName },
            ),
          });
          const payload = await response.json();
          if (!response.ok) {
            throw new Error(payload?.error ?? "Could not create the order.");
          }
          toast.success(
            `Order created for ${planName ?? apiName ?? "your selection"}.`,
          );
          router.push("/dashboard/orders");
          router.refresh();
        } catch (caught) {
          toast.error(
            caught instanceof Error
              ? caught.message
              : "Could not create the order.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Working…" : (label ?? "Request access")}
    </Button>
  );
}
