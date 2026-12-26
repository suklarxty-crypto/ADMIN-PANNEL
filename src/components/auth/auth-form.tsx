"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AlertCircle, ArrowRight, LoaderCircle } from "lucide-react";

import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";
type Status = "idle" | "submitting" | "success";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readableAuthError(
  error: { code?: string; message?: string; status?: number } | null,
  mode: Mode,
): string {
  if (!error) return "We could not complete that request. Please try again.";
  if (error.code === "USER_ALREADY_EXISTS") {
    return "An account with this email already exists. Sign in instead.";
  }
  if (error.code === "INVALID_EMAIL_OR_PASSWORD") {
    return "Email or password is incorrect. Check both and try again.";
  }
  if (error.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (mode === "sign-in" && error.message?.toLowerCase().includes("invalid")) {
    return "Email or password is incorrect. Check both and try again.";
  }
  return error.message || "Something went wrong. Please try again.";
}

export function AuthForm({ mode, redirectTo }: { mode: Mode; redirectTo: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);

  const isSignUp = mode === "sign-up";
  const busy = status === "submitting" || status === "success";

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (isSignUp && name.trim().length < 2) {
      errors.name = "Enter your full name.";
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      errors.email = "Enter your email address.";
    } else if (!EMAIL_PATTERN.test(cleanEmail)) {
      errors.email = "Enter a valid email address, like name@example.com.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    } else if (isSignUp && password.length < 8) {
      errors.password = "Use at least 8 characters.";
    }
    if (isSignUp && confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
    if (isSignUp && !agreed) {
      errors.terms = "Please tick the box to accept the Terms & Conditions and Privacy Policy.";
    }
    return errors;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const errors = validate();
    setFieldErrors(errors);
    setFormError("");
    if (Object.keys(errors).length > 0) {
      if (errors.name) nameRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      else if (errors.confirmPassword) confirmRef.current?.focus();
      else agreeRef.current?.focus();
      return;
    }

    setStatus("submitting");
    try {
      const cleanEmail = email.trim().toLowerCase();
      const result = isSignUp
        ? await authClient.signUp.email({
            name: name.trim(),
            email: cleanEmail,
            password,
          })
        : await authClient.signIn.email({
            email: cleanEmail,
            password,
          });

      if (result.error) {
        setStatus("idle");
        setFormError(readableAuthError(result.error, mode));
        return;
      }

      setStatus("success");
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setStatus("idle");
      setFormError("We could not reach the auth service. Check your connection and try again.");
    }
  }

  const switchHref = `${isSignUp ? "/auth/sign-in" : "/auth/sign-up"}?redirectTo=${encodeURIComponent(redirectTo)}`;

  return (
    <section className="auth-page">
      <div className="container-narrow auth-container">
        <div className="card card-solid auth-card">
          <div className="auth-head">
            <p className="eyebrow">{isSignUp ? "Create an account" : "Welcome back"}</p>
            <h1 className="display">
              {isSignUp ? "Start checking vehicles." : "Sign in to continue."}
            </h1>
            <p>
              {isSignUp
                ? "Use your email to create an account. A secure cookie keeps you signed in for vehicle lookups."
                : "Sign in with your email and password to open the vehicle lookup."}
            </p>
          </div>

          <form className="auth-form" onSubmit={submit} noValidate>
            {isSignUp ? (
              <div className="auth-field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  name="name"
                  ref={nameRef}
                  className="auth-input"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "auth-name-error" : undefined}
                  placeholder="Your name"
                  disabled={busy}
                />
                {fieldErrors.name ? (
                  <p className="auth-field-error" id="auth-name-error">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                name="email"
                ref={emailRef}
                className="auth-input"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
                placeholder="name@example.com"
                disabled={busy}
              />
              {fieldErrors.email ? (
                <p className="auth-field-error" id="auth-email-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                name="password"
                ref={passwordRef}
                className="auth-input"
                type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
                placeholder={isSignUp ? "At least 8 characters" : "Your password"}
                disabled={busy}
              />
              {fieldErrors.password ? (
                <p className="auth-field-error" id="auth-password-error">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            {isSignUp ? (
              <div className="auth-field">
                <label htmlFor="auth-confirm-password">Confirm password</label>
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  ref={confirmRef}
                  className="auth-input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? "auth-confirm-password-error" : undefined
                  }
                  placeholder="Repeat your password"
                  disabled={busy}
                />
                {fieldErrors.confirmPassword ? (
                  <p className="auth-field-error" id="auth-confirm-password-error">
                    {fieldErrors.confirmPassword}
                  </p>
                ) : null}
              </div>
            ) : null}

            {isSignUp ? (
              <div className="auth-check">
                <label htmlFor="auth-terms" className="auth-check-label">
                  <input
                    id="auth-terms"
                    name="terms"
                    ref={agreeRef}
                    type="checkbox"
                    className="auth-checkbox"
                    checked={agreed}
                    onChange={(event) => {
                      setAgreed(event.target.checked);
                      if (fieldErrors.terms) {
                        setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.terms)}
                    aria-describedby={fieldErrors.terms ? "auth-terms-error" : undefined}
                    disabled={busy}
                  />
                  <span>
                    I agree to the <Link href="/terms">Terms &amp; Conditions</Link> and{" "}
                    <Link href="/privacy">Privacy Policy</Link>.
                  </span>
                </label>
                {fieldErrors.terms ? (
                  <p className="auth-field-error" id="auth-terms-error">
                    {fieldErrors.terms}
                  </p>
                ) : null}
              </div>
            ) : null}

            {formError ? (
              <div className="auth-alert" role="alert">
                <AlertCircle size={16} />
                <p>{formError}</p>
              </div>
            ) : null}

            {status === "success" ? (
              <p className="auth-success" role="status">
                {isSignUp ? "Account created. Opening the lookup…" : "Signed in. Opening the lookup…"}
              </p>
            ) : null}

            <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
              {status === "submitting" ? (
                <>
                  <LoaderCircle size={16} className="spin" />
                  {isSignUp ? "Creating account…" : "Signing in…"}
                </>
              ) : status === "success" ? (
                <>
                  <LoaderCircle size={16} className="spin" />
                  Opening lookup…
                </>
              ) : (
                <>
                  {isSignUp ? "Create account" : "Sign in"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            {isSignUp ? "Already have an account?" : "New to AFT VEHICLE INFO?"}{" "}
            <Link href={switchHref}>{isSignUp ? "Sign in" : "Create an account"}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
