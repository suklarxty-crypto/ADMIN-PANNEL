import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ path: string }>;
  searchParams: Promise<{ redirectTo?: string | string[] }>;
};

function safeRedirect(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/auth/")) {
    return "/lookup";
  }
  return raw;
}

export default async function AuthPage({ params, searchParams }: Props) {
  const { path } = await params;
  if (path !== "sign-in" && path !== "sign-up") {
    notFound();
  }

  const query = await searchParams;
  const redirectTo = safeRedirect(query.redirectTo);

  const session = await auth.api.getSession({ headers: await headers() });
  if (session) {
    redirect(redirectTo);
  }

  return <AuthForm mode={path} redirectTo={redirectTo} />;
}
