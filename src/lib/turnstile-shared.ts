export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

/**
 * Public Turnstile site key. In development a Cloudflare test key is used so
 * the widget renders without real credentials; production requires a live key.
 */
export function turnstileSiteKey(): string | null {
  const configured = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();
  const isProduction = process.env.NODE_ENV === "production";

  if (configured && !(isProduction && configured === TURNSTILE_TEST_SITE_KEY)) {
    return configured;
  }
  if (!isProduction) return TURNSTILE_TEST_SITE_KEY;
  return null;
}

export function turnstileSiteMode(): "live" | "test" | "missing" {
  const configured = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();
  const isProduction = process.env.NODE_ENV === "production";
  if (configured && !(isProduction && configured === TURNSTILE_TEST_SITE_KEY)) {
    return configured === TURNSTILE_TEST_SITE_KEY ? "test" : "live";
  }
  return isProduction ? "missing" : "test";
}
