import { AuthForm } from "@/components/auth/auth-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign in",
  description:
    "Sign in to your ANSH AFT API PANNEL account to manage API keys, usage and billing.",
  path: "/login",
  noIndex: true,
});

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
