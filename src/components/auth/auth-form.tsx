"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type Mode = "login" | "register" | "forgot-password" | "verify-email";

const COPY: Record<
  Mode,
  { title: string; subtitle: string; submit: string }
> = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to manage your APIs, keys and usage.",
    submit: "Sign in",
  },
  register: {
    title: "Create your account",
    subtitle: "Start with credits and a scoped API key in minutes.",
    submit: "Create account",
  },
  "forgot-password": {
    title: "Reset your password",
    subtitle: "We will email you a secure reset link.",
    submit: "Send reset link",
  },
  "verify-email": {
    title: "Verify your email",
    subtitle: "We will send a verification link to your inbox.",
    submit: "Send verification email",
  },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const copy = COPY[mode];

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [twoFactorRequired, setTwoFactorRequired] = React.useState(false);
  const [twoFactorCode, setTwoFactorCode] = React.useState("");
  const [trustDevice, setTrustDevice] = React.useState(false);
  const twoFactorStep = mode === "login" && twoFactorRequired;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (mode === "login" && twoFactorRequired) {
      const code = twoFactorCode.trim();
      if (!/^\d{6}$/.test(code)) {
        setError("Enter the 6-digit code from your authenticator app.");
        return;
      }
      setLoading(true);
      try {
        const result = await authClient.twoFactor.verifyTotp({
          code,
          trustDevice,
        });
        if (result.error) {
          setError(result.error.message ?? "That code was not accepted.");
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } catch {
        setError("Something went wrong. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode !== "login" && mode !== "register" && !email.trim()) {
      setError("Enter the email address on your account.");
      return;
    }
    if ((mode === "login" || mode === "register") && password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const result = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
          callbackURL: "/dashboard",
        });
        if (result.error) {
          setError(result.error.message ?? "Sign in failed.");
          return;
        }
        // The server keeps the sign-in pending and asks for a second factor.
        const data = result.data as { twoFactorRedirect?: boolean } | null;
        if (data?.twoFactorRedirect) {
          setTwoFactorRequired(true);
          setTwoFactorCode("");
          setError(null);
          return;
        }
        router.push("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "register") {
        const result = await authClient.signUp.email({
          email: email.trim().toLowerCase(),
          password,
          name: name.trim() || email.split("@")[0],
          callbackURL: "/dashboard",
        });
        if (result.error) {
          setError(result.error.message ?? "Could not create the account.");
          return;
        }
        setSuccess(
          "Account created. If email verification is required, check your inbox.",
        );
        router.push("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({
          email: email.trim().toLowerCase(),
          redirectTo: "/login",
        });
        if (result.error) {
          setError(result.error.message ?? "Could not send the reset email.");
          return;
        }
        setSuccess("If that address has an account, a reset link is on its way.");
        return;
      }

      const result = await authClient.sendVerificationEmail({
        email: email.trim().toLowerCase(),
        callbackURL: "/dashboard",
      });
      if (result.error) {
        setError(result.error.message ?? "Could not send the verification email.");
        return;
      }
      setSuccess("Verification email sent.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="w-full max-w-md"
    >
      <div className="mb-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[#7c3aed] text-sm font-bold text-white">
            Z
          </span>
          <span className="text-sm font-semibold">ANSH AFT API PANNEL</span>
        </Link>
      </div>

      <h1 className="text-xl font-semibold tracking-tight">
        {mode === "login" && twoFactorRequired
          ? "Two-factor verification"
          : copy.title}
      </h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        {mode === "login" && twoFactorRequired
          ? "Enter the 6-digit code from your authenticator app."
          : copy.subtitle}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {twoFactorStep ? (
          <>
            <div>
              <Label htmlFor="auth-2fa">Authentication code</Label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                <Input
                  id="auth-2fa"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(event) =>
                    setTwoFactorCode(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="000000"
                  className="pl-9 tracking-[0.4em]"
                  required
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
              <input
                type="checkbox"
                checked={trustDevice}
                onChange={(event) => setTrustDevice(event.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--color-border-strong)]"
              />
              Trust this device for 30 days
            </label>
          </>
        ) : (
          <>
            {mode === "register" ? (
              <div>
                <Label htmlFor="auth-name">Full name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ada Lovelace"
                    className="pl-9"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <Label htmlFor="auth-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                <Input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="pl-9"
                  required
                />
              </div>
            </div>

            {mode === "login" || mode === "register" ? (
              <div>
                <Label htmlFor="auth-password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••••"
                    className="pl-9 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-subtle)] hover:text-[var(--color-foreground)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {mode === "register" ? (
                  <p className="mt-1 text-xs text-[var(--color-subtle)]">
                    Use at least 10 characters. A password manager is recommended.
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        )}

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[var(--color-danger)]"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        ) : null}

        {success ? (
          <p
            role="status"
            className="flex items-start gap-2 rounded-lg border border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.08)] px-3 py-2 text-xs text-[var(--color-success)]"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {success}
          </p>
        ) : null}

        {twoFactorStep ? (
          <>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Verifying…" : "Verify and sign in"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setTwoFactorRequired(false);
                setTwoFactorCode("");
                setError(null);
              }}
            >
              Use a different account
            </Button>
          </>
        ) : (
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Working…" : copy.submit}
          </Button>
        )}
      </form>

      <div className="mt-6 space-y-2 text-xs text-[var(--color-muted)]">
        {mode === "login" ? (
          <>
            <p>
              <Link href="/forgot-password" className="hover:text-[var(--color-foreground)]">
                Forgot your password?
              </Link>
            </p>
            <p>
              No account yet?{" "}
              <Link href="/register" className="text-[var(--color-primary)] hover:underline">
                Create one
              </Link>
            </p>
          </>
        ) : null}
        {mode === "register" ? (
          <p>
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--color-primary)] hover:underline">
              Sign in
            </Link>
          </p>
        ) : null}
        {mode === "forgot-password" || mode === "verify-email" ? (
          <p>
            <Link href="/login" className="text-[var(--color-primary)] hover:underline">
              Back to sign in
            </Link>
          </p>
        ) : null}
      </div>
    </motion.div>
  );
}
