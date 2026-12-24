"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";

type Mode = "login" | "register" | "forgot-password" | "verify-email";

type Step =
  | "credentials"
  | "verify-email"
  | "mfa-otp"
  | "mfa-totp"
  | "reset-password"
  | "done";

const MODE_COPY: Record<Mode, { title: string; subtitle: string; submit: string }> =
  {
    login: {
      title: "Welcome back",
      subtitle: "Sign in with your password and an emailed one-time code.",
      submit: "Sign in",
    },
    register: {
      title: "Create your account",
      subtitle: "Verify your Gmail address with a one-time code to get started.",
      submit: "Create account",
    },
    "forgot-password": {
      title: "Reset your password",
      subtitle: "We will email you a 6-digit code to confirm it is you.",
      submit: "Send reset code",
    },
    "verify-email": {
      title: "Verify your email",
      subtitle: "We will email you a 6-digit verification code.",
      submit: "Send verification code",
    },
  };

function passwordPolicyError(password: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (password.length > 128) return "Passwords must be 128 characters or fewer.";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Include at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Include at least one special character.";
  }
  return null;
}

function errorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const copy = MODE_COPY[mode];

  const [step, setStep] = React.useState<Step>("credentials");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [otp, setOtp] = React.useState("");
  const [trustDevice, setTrustDevice] = React.useState(false);
  const [sentTo, setSentTo] = React.useState("");
  const [mfaMethods, setMfaMethods] = React.useState<string[]>([]);
  const [otpSent, setOtpSent] = React.useState(false);
  const [captchaToken, setCaptchaToken] = React.useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  function resetCaptcha() {
    setCaptchaToken(null);
    setCaptchaResetKey((key) => key + 1);
  }

  function requireCaptcha(): { headers: Record<string, string> } | null {
    if (!captchaToken) {
      setError("Complete the security check first.");
      return null;
    }
    return { headers: { "x-captcha-response": captchaToken } };
  }

  function backToCredentials() {
    setStep("credentials");
    setPassword("");
    setOtp("");
    setOtpSent(false);
    setError(null);
    setSuccess(null);
    resetCaptcha();
  }

  async function sendLoginOtp() {
    setError(null);
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.twoFactor.sendOtp({}, captcha);
      if (result.error) {
        setError(result.error.message ?? "Could not send the sign-in code.");
        return;
      }
      setOtp("");
      setOtpSent(true);
      setSuccess(`We sent a 6-digit sign-in code to ${sentTo || email}.`);
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (step === "credentials") {
      await handleCredentials();
      return;
    }
    if (step === "verify-email") {
      await handleVerifyEmail();
      return;
    }
    if (step === "mfa-otp") {
      await handleVerifyLoginOtp();
      return;
    }
    if (step === "mfa-totp") {
      await handleVerifyTotp();
      return;
    }
    if (step === "reset-password") {
      await handleResetPassword();
    }
  }

  async function handleCredentials() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Enter your email address.");
      return;
    }

    if (mode === "login") {
      if (!password) {
        setError("Enter your password.");
        return;
      }
      const captcha = requireCaptcha();
      if (!captcha) return;
      setLoading(true);
      try {
        const result = await authClient.signIn.email(
          {
            email: normalizedEmail,
            password,
            callbackURL: "/dashboard",
          },
          captcha,
        );
        if (result.error) {
          if (errorCode(result.error) === "EMAIL_NOT_VERIFIED") {
            setSentTo(normalizedEmail);
            setStep("verify-email");
            setOtp("");
            setSuccess(
              "Your email is not verified yet. We sent a 6-digit code to your inbox.",
            );
            resetCaptcha();
            return;
          }
          setError(result.error.message ?? "Sign in failed.");
          resetCaptcha();
          return;
        }
        const data = result.data as {
          twoFactorRedirect?: boolean;
          twoFactorMethods?: string[];
        } | null;
        if (data?.twoFactorRedirect) {
          const methods = data.twoFactorMethods ?? [];
          setSentTo(normalizedEmail);
          setMfaMethods(methods);
          setOtp("");
          setOtpSent(false);
          setSuccess(null);
          setPassword("");
          setStep(
            methods.includes("totp") || !methods.includes("otp")
              ? "mfa-totp"
              : "mfa-otp",
          );
          resetCaptcha();
          return;
        }
        router.push("/dashboard");
        router.refresh();
        return;
      } catch {
        setError("Something went wrong. Please try again.");
        return;
      } finally {
        setLoading(false);
      }
    }

    if (mode === "register") {
      const weakness = passwordPolicyError(password);
      if (weakness) {
        setError(weakness);
        return;
      }
      const captcha = requireCaptcha();
      if (!captcha) return;
      setLoading(true);
      try {
        const result = await authClient.signUp.email(
          {
            email: normalizedEmail,
            password,
            name: name.trim() || normalizedEmail.split("@")[0],
            callbackURL: "/dashboard",
          },
          captcha,
        );
        if (result.error) {
          setError(result.error.message ?? "Could not create the account.");
          resetCaptcha();
          return;
        }
        setSentTo(normalizedEmail);
        setPassword("");
        setOtp("");
        setStep("verify-email");
        setSuccess(
          `Account created. Enter the 6-digit code we sent to ${normalizedEmail}.`,
        );
        resetCaptcha();
        return;
      } catch {
        setError("Something went wrong. Please try again.");
        return;
      } finally {
        setLoading(false);
      }
    }

    if (mode === "forgot-password") {
      const captcha = requireCaptcha();
      if (!captcha) return;
      setLoading(true);
      try {
        const result = await authClient.emailOtp.requestPasswordReset(
          { email: normalizedEmail },
          captcha,
        );
        if (result.error) {
          setError(result.error.message ?? "Could not send the reset code.");
          resetCaptcha();
          return;
        }
        setSentTo(normalizedEmail);
        setOtp("");
        setNewPassword("");
        setConfirmNewPassword("");
        setStep("reset-password");
        setSuccess(
          "If that address has an account, a 6-digit reset code is on its way.",
        );
        resetCaptcha();
        return;
      } catch {
        setError("Something went wrong. Please try again.");
        return;
      } finally {
        setLoading(false);
      }
    }

    // verify-email mode: request a fresh verification code
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp(
        { email: normalizedEmail, type: "email-verification" },
        captcha,
      );
      if (result.error) {
        setError(
          result.error.message ?? "Could not send the verification code.",
        );
        resetCaptcha();
        return;
      }
      setSentTo(normalizedEmail);
      setOtp("");
      setStep("verify-email");
      setSuccess(
        "If that address has an account, a 6-digit verification code is on its way.",
      );
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmail() {
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.emailOtp.verifyEmail(
        { email: sentTo, otp: code },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "That code was not accepted.");
        resetCaptcha();
        return;
      }
      if (mode === "login") {
        setStep("credentials");
        setPassword("");
        setOtp("");
        setError(null);
        setSuccess("Email verified. Enter your password to continue.");
        resetCaptcha();
        return;
      }
      setStep("done");
      setOtp("");
      setSuccess("Email verified. You can now sign in.");
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resendVerificationEmail() {
    setError(null);
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp(
        {
          email: sentTo || email.trim().toLowerCase(),
          type: "email-verification",
        },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "Could not resend the code.");
        return;
      }
      setOtp("");
      setSuccess("A new 6-digit code is on its way.");
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyLoginOtp() {
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.twoFactor.verifyOtp(
        { code, trustDevice },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "That code was not accepted.");
        resetCaptcha();
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTotp() {
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.twoFactor.verifyTotp(
        { code, trustDevice },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "That code was not accepted.");
        resetCaptcha();
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit reset code from your email.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("The new passwords do not match.");
      return;
    }
    const weakness = passwordPolicyError(newPassword);
    if (weakness) {
      setError(weakness);
      return;
    }
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.emailOtp.resetPassword(
        { email: sentTo, otp: code, password: newPassword },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "Could not reset the password.");
        resetCaptcha();
        return;
      }
      setStep("done");
      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setError(null);
      setSuccess("Password updated. Sign in with your new password.");
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resendPasswordReset() {
    setError(null);
    const captcha = requireCaptcha();
    if (!captcha) return;
    setLoading(true);
    try {
      const result = await authClient.emailOtp.requestPasswordReset(
        { email: sentTo || email.trim().toLowerCase() },
        captcha,
      );
      if (result.error) {
        setError(result.error.message ?? "Could not resend the reset code.");
        return;
      }
      setOtp("");
      setSuccess("A new 6-digit reset code is on its way.");
      resetCaptcha();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const needsCaptcha = step !== "done";

  const heading =
    step === "verify-email"
      ? "Verify your email"
      : step === "mfa-otp"
        ? "Email verification code"
        : step === "mfa-totp"
          ? "Two-factor verification"
          : step === "reset-password"
            ? "Set a new password"
            : step === "done"
              ? mode === "forgot-password"
                ? "Password updated"
                : "Email verified"
              : copy.title;

  const description =
    step === "verify-email"
      ? `Enter the 6-digit code sent to ${sentTo || "your email"}.`
      : step === "mfa-otp"
        ? `Enter the 6-digit sign-in code sent to ${sentTo || "your email"}.`
        : step === "mfa-totp"
          ? "Enter the 6-digit code from your authenticator app."
          : step === "reset-password"
            ? `Enter the 6-digit reset code sent to ${sentTo} and choose a new password.`
            : step === "done"
              ? "You can continue to sign in."
              : copy.subtitle;

  const submitLabel =
    step === "verify-email"
      ? "Verify email"
      : step === "mfa-otp" || step === "mfa-totp"
        ? "Verify and sign in"
        : step === "reset-password"
          ? "Update password"
          : copy.submit;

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

      <h1 className="text-xl font-semibold tracking-tight">{heading}</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">{description}</p>

      {step === "done" ? (
        <div className="mt-6 space-y-4">
          {success ? (
            <p
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.08)] px-3 py-2 text-xs text-[var(--color-success)]"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {success}
            </p>
          ) : null}
          <Button asChild className="w-full">
            <Link href="/login">Continue to sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {step === "credentials" ? (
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
                    placeholder="you@gmail.com"
                    className="pl-9"
                    required
                  />
                </div>
                {mode === "register" ? (
                  <p className="mt-1 text-xs text-[var(--color-subtle)]">
                    Registration is currently limited to @gmail.com addresses.
                  </p>
                ) : null}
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
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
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
                      At least 10 characters with upper and lower case letters,
                      a number and a special character.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          {step === "verify-email" ? (
            <div>
              <Label htmlFor="auth-verify-otp">Verification code</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                <Input
                  id="auth-verify-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(event) =>
                    setOtp(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="000000"
                  className="pl-9 tracking-[0.4em]"
                  required
                />
              </div>
            </div>
          ) : null}

          {step === "mfa-otp" || step === "mfa-totp" ? (
            <>
              <div>
                <Label htmlFor="auth-mfa">
                  {step === "mfa-totp" ? "Authentication code" : "Sign-in code"}
                </Label>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-mfa"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, ""))
                    }
                    placeholder="000000"
                    className="pl-9 tracking-[0.4em]"
                    required
                  />
                </div>
                {step === "mfa-otp" ? (
                  <button
                    type="button"
                    onClick={sendLoginOtp}
                    disabled={loading}
                    className="mt-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline disabled:opacity-60"
                  >
                    {otpSent ? "Resend code" : "Send code to my email"}
                  </button>
                ) : null}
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
              {mfaMethods.includes("otp") && mfaMethods.includes("totp") ? (
                <button
                  type="button"
                  onClick={() => {
                    setStep(step === "mfa-otp" ? "mfa-totp" : "mfa-otp");
                    setOtp("");
                    setError(null);
                    setSuccess(null);
                    resetCaptcha();
                  }}
                  className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                >
                  {step === "mfa-otp"
                    ? "Use authenticator app instead"
                    : "Use email code instead"}
                </button>
              ) : null}
            </>
          ) : null}

          {step === "reset-password" ? (
            <>
              <div>
                <Label htmlFor="auth-reset-otp">Reset code</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-reset-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, ""))
                    }
                    placeholder="000000"
                    className="pl-9 tracking-[0.4em]"
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="auth-new-password">New password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="••••••••••"
                    className="pl-9 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((value) => !value)}
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--color-subtle)] hover:text-[var(--color-foreground)]"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <Label htmlFor="auth-confirm-password">
                  Confirm new password
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-subtle)]" />
                  <Input
                    id="auth-confirm-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(event) =>
                      setConfirmNewPassword(event.target.value)
                    }
                    placeholder="••••••••••"
                    className="pl-9"
                    required
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--color-subtle)]">
                  At least 10 characters with upper and lower case letters, a
                  number and a special character.
                </p>
              </div>
            </>
          ) : null}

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

          {needsCaptcha ? (
            <TurnstileWidget
              onToken={setCaptchaToken}
              resetKey={captchaResetKey}
              action={mode}
            />
          ) : null}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Working…" : submitLabel}
          </Button>

          {step === "credentials" ? null : (
            <div className="flex flex-col gap-2">
              {step === "verify-email" ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={resendVerificationEmail}
                  disabled={loading}
                >
                  Resend verification code
                </Button>
              ) : null}
              {step === "reset-password" ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={resendPasswordReset}
                  disabled={loading}
                >
                  Resend reset code
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={backToCredentials}
              >
                {step === "mfa-otp" || step === "mfa-totp"
                  ? "Use a different account"
                  : "Back"}
              </Button>
            </div>
          )}
        </form>
      )}

      <div className="mt-6 space-y-2 text-xs text-[var(--color-muted)]">
        {mode === "login" ? (
          <>
            <p>
              <Link
                href="/forgot-password"
                className="hover:text-[var(--color-foreground)]"
              >
                Forgot your password?
              </Link>
            </p>
            <p>
              Email not verified?{" "}
              <Link
                href="/verify-email"
                className="hover:text-[var(--color-foreground)]"
              >
                Verify it here
              </Link>
            </p>
            <p>
              No account yet?{" "}
              <Link
                href="/register"
                className="text-[var(--color-primary)] hover:underline"
              >
                Create one
              </Link>
            </p>
          </>
        ) : null}
        {mode === "register" ? (
          <p>
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-[var(--color-primary)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        ) : null}
        {mode === "forgot-password" || mode === "verify-email" ? (
          <p>
            <Link
              href="/login"
              className="text-[var(--color-primary)] hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        ) : null}
      </div>
    </motion.div>
  );
}
