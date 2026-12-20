import { z } from "zod";

/**
 * Verifies a Cloudflare Turnstile token when the secret is configured.
 * Returns `null` when Turnstile is not configured (local development).
 */
export async function verifyTurnstile(
  token: string | null,
  ipAddress?: string | null,
): Promise<{ ok: boolean; error?: string } | null> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return null;
  if (!token) return { ok: false, error: "Captcha verification is required." };

  const body = new FormData();
  body.set("secret", secret);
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

export const captchaSchema = z.object({ token: z.string().optional().nullable() });
