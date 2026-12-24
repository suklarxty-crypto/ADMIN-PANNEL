import { AuthForm } from "@/components/auth/auth-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Verify email",
  description:
    "Confirm your email address to activate your ANSH AFT API PANNEL account.",
  path: "/verify-email",
  noIndex: true,
});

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
