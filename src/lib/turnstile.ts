import { z } from "zod";

export const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";

export const CAPTCHA_PROTECTED_ENDPOINTS = [
  "/sign-up/email",
  "/sign-in/email",
  "/email-otp/send-verification-otp",
  "/email-otp/verify-email",
  "/email-otp/request-password-reset",
  "/email-otp/reset-password",
  "/two-factor/send-otp",
  "/two-factor/verify-otp",
  "/two-factor/verify-totp",
] as const;

export type TurnstileMode = "live" | "test" | "missing";

/**
 * Resolves the server-side Turnstile configuration. Production is fail-closed:
 * missing credentials or Cloudflare's always-pass test secret are treated as
 * unconfigured so protected auth endpoints refuse to run without real CAPTCHA.
 */
export function turnstileServerConfig(): {
  secretKey: string;
  mode: TurnstileMode;
} {
  const configured = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  const isProduction = process.env.NODE_ENV === "production";

  if (configured) {
    const isTest = configured === TURNSTILE_TEST_SECRET_KEY;
    if (!isProduction || !isTest) {
      return { secretKey: configured, mode: isTest ? "test" : "live" };
    }
  }
  if (!isProduction) {
    return { secretKey: TURNSTILE_TEST_SECRET_KEY, mode: "test" };
  }
  return { secretKey: "", mode: "missing" };
}

export function isCaptchaProtectedPath(path: string): boolean {
  return (CAPTCHA_PROTECTED_ENDPOINTS as readonly string[]).includes(path);
}

/**
 * Verifies a Cloudflare Turnstile token. Never returns null: when CAPTCHA is
 * not configured in production the check fails closed.
 */
export async function verifyTurnstile(
  token: string | null,
  ipAddress?: string | null,
): Promise<{ ok: boolean; error?: string }> {
  const config = turnstileServerConfig();
  if (config.mode === "missing") {
    return {
      ok: false,
      error: "Captcha is not configured. Set TURNSTILE_SECRET_KEY.",
    };
  }
  if (!token) return { ok: false, error: "Captcha verification is required." };

  const body = new FormData();
  body.set("secret", config.secretKey);
  body.set("response", token);
  if (ipAddress) body.set("remoteip", ipAddress);

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body },
    );
    const result = (await response.json()) as { success?: boolean };
    if (!result.success) {
      return { ok: false, error: "Captcha verification failed. Please try again." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Captcha service is unavailable." };
  }
}

export const captchaSchema = z.object({
  token: z.string().optional().nullable(),
});
