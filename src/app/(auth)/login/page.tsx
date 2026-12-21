import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <div>
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-[var(--color-subtle)]">
        Access your ANSH AFT API PANNEL account.
      </p>
      <AuthForm mode="login" />
    </div>
  );
}
