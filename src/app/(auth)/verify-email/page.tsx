import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Verify email" };

export default function Page() {
  return (
    <div>
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-[var(--color-subtle)]">
        Confirm your email address.
      </p>
      <AuthForm mode="verify-email" />
    </div>
  );
}
