import { AuthForm } from "@/components/auth/auth-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Reset password",
  description:
    "Reset the password for your ANSH AFT API PANNEL account by email.",
  path: "/forgot-password",
  noIndex: true,
});

export default function Page() {
  return (
    <div>
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-[var(--color-subtle)]">
        Recover access to your account.
      </p>
      <AuthForm mode="forgot-password" />
    </div>
  );
}
