import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function Page() {
  return (
    <div>
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-[var(--color-subtle)]">
        Start using the Zenith API Cloud gateway.
      </p>
      <AuthForm mode="register" />
    </div>
  );
}
