"use client";

import * as React from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";

export function CopyEndpointButton({
  slug,
  label = "Copy API Endpoint",
}: {
  slug: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        const value = `${origin}/api/v1/${slug}`;
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success("Endpoint copied to clipboard.");
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          toast.error("Could not copy to clipboard.");
        }
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] px-3 text-[11px] font-medium transition-colors hover:border-[var(--color-primary)]"
    >
      <Copy className="h-3 w-3" />
      {copied ? "Copied" : label}
    </button>
  );
}
