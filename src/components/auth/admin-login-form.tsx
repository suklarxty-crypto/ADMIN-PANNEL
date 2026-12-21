"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [remember, setRemember] = React.useState(true);
  const [step, setStep] = React.useState<"credentials" | "mfa">("credentials");
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function reportAttempt(success: boolean, reason?: string) {
    try {
      await fetch("/api/login-attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: email,
          success,
          reason: reason ?? null,
          ipAddress: null,
          userAgent: navigator.userAgent,
        }),
      });
    } catch {
      /* reporting failures must never block sign-in */
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: remember,
        callbackURL: "/admin/dashboard",
      });

      if (result.error) {
        await reportAttempt(false, result.error.message ?? "invalid_credentials");
        setError(
          result.error.message ??
            "Those credentials were not recognised. Check them and try again.",
        );
        return;
      }

      await reportAttempt(true);

      const data = result.data as
        | { twoFactorRedirect?: boolean; twoFactor?: boolean }
        | undefined;

      if (data?.twoFactorRedirect) {
        setStep("mfa");
        setError(null);
        return;
      }

      toast.success("Signed in to the admin panel");
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      await reportAttempt(false, "exception");
      setError("Something went wrong while signing in. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMfaSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!code.trim()) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.twoFactor.verifyTotp({
        code: code.trim(),
        trustDevice: remember,
      });
      if (result.error) {
        setError(result.error.message ?? "That code was not accepted.");
        return;
      }
      toast.success("Verification complete");
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Verification failed. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.form
      onSubmit={step === "mfa" ? handleMfaSubmit : handleSubmit}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-4"
    >
      {step === "credentials" ? (
        <>
          <div>
            <Label htmlFor="admin-email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
              <Input
                id="admin-email"
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="admin@ansh-aft.example"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="pl-9"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="admin-password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
              <Input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pl-9 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-subtle)] transition-colors hover:text-[var(--color-foreground)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--color-muted)]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 rounded border-[var(--color-border-strong)] bg-[var(--color-surface-2)] accent-[var(--color-primary)]"
              />
              Keep me signed in
            </label>
            <a
              href="/forgot-password"
              className="text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              Forgot password?
            </a>
          </div>
        </>
      ) : (
        <>
          <div className="rounded-lg border border-[rgba(59,130,246,0.3)] bg-[rgba(59,130,246,0.08)] p-3 text-xs text-[var(--color-muted)]">
            <ShieldCheck className="mb-1.5 h-4 w-4 text-[var(--color-primary)]" />
            Two-factor verification is required for this administrator account.
          </div>
          <div>
            <Label htmlFor="admin-mfa">Authentication code</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
              <Input
                id="admin-mfa"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="pl-9 tracking-[0.3em]"
                maxLength={6}
                required
              />
            </div>
          </div>
        </>
      )}

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] px-3 py-2 text-xs text-[var(--color-danger)]"
        >
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading
          ? step === "mfa"
            ? "Verifying…"
            : "Signing in…"
          : step === "mfa"
            ? "Verify code"
            : "Sign in securely"}
      </Button>

      {step === "mfa" ? (
        <button
          type="button"
          onClick={() => {
            setStep("credentials");
            setCode("");
            setError(null);
          }}
          className="w-full text-center text-xs text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
        >
          Back to sign in
        </button>
      ) : null}
    </motion.form>
  );
}
