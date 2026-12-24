import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { pageMetadata } from "@/lib/seo";
import { getSessionInfo } from "@/lib/session";

export const metadata = pageMetadata({
  title: "Admin sign in",
  description: "Restricted administrator access for ANSH AFT API PANNEL.",
  path: "/admin/login",
  noIndex: true,
});

export default async function AdminLoginPage() {
  const session = await getSessionInfo();
  if (session?.isAdmin) redirect("/admin/dashboard");

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--color-background)] px-4 py-10">
      <div className="pointer-events-none absolute inset-0 cyber-grid opacity-60" />
      <div className="pointer-events-none absolute -left-32 top-1/4 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.22),transparent_65%)] blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.16),transparent_65%)] blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(59,130,246,0.6)] to-transparent" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] shadow-[0_12px_40px_-12px_rgba(59,130,246,0.9)]">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--color-foreground)]">
            ANSH AFT Control
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Restricted administrator access
          </p>
        </div>

        <div className="card-surface glass p-6">
          <AdminLoginForm />
        </div>

        <p className="mt-6 text-center text-xs text-[var(--color-subtle)]">
          Administrator accounts are provisioned by the platform owner.{" "}
          <Link href="/login" className="text-[var(--color-muted)] hover:underline">
            Customer sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
