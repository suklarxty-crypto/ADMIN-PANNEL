export const PLATFORM_NAME = "ANSH AFT API PANNEL";
export const PLATFORM_TAGLINE =
  "Discover and integrate powerful APIs through one reliable platform.";

/** Public base URL of this deployment, used in documentation examples. */
export function publicBaseUrl() {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "";
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

export function gatewayExample(slug: string, query = "") {
  const base = publicBaseUrl();
  return `${base}/api/v1/${slug}${query ? `?${query}` : ""}`;
}
