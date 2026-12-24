import { AuthForm } from "@/components/auth/auth-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Create account",
  description:
    "Create a free ANSH AFT API PANNEL account and start integrating APIs through one gateway.",
  path: "/register",
  noIndex: true,
});

export default function Page() {
  return (
    <div>
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-[var(--color-subtle)]">
        Start using the ANSH AFT API PANNEL gateway.
      </p>
      <AuthForm mode="register" />
    </div>
  );
}
