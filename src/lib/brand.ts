export const PLATFORM_NAME = "ANSH AFT API PANNEL";
export const PLATFORM_TAGLINE =
  "Discover and integrate powerful APIs through one reliable platform.";
export const FOUNDER_NAME = "Ansh Aft";
export const FOUNDER_ALTERNATE_NAMES = [
  "ANSH AFT",
  "Ansh Aft Official",
  "ANSH AFT Official",
];
export const PLATFORM_ALTERNATE_NAMES = [
  "ANSH AFT",
  "ANSH AFT API PANEL",
  "ANSH AFT API PANNEL",
];
export const GITHUB_PROFILE = "https://github.com/anshaftofficial";
export const MAIL_PROJECT = "https://ansh-aft-mail.netlify.app/";
export const MAIL_PROJECT_NAME = "ANSH AFT Mail";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

let warnedMissingSiteUrl = false;

/** Absolute site URL used for canonical links, sitemaps and structured data. */
export function siteUrl() {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "";
  const trimmed = configured.trim().replace(/\/$/, "");
  if (!trimmed) {
    if (process.env.NODE_ENV === "production" && !warnedMissingSiteUrl) {
      warnedMissingSiteUrl = true;
      console.warn(
        "[seo] NEXT_PUBLIC_APP_URL is not set at build time; canonical URLs, sitemap and structured data fall back to http://localhost:4000.",
      );
    }
    return "http://localhost:4000";
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol === "http:" && !LOCAL_HOSTS.has(url.hostname)) {
      url.protocol = "https:";
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return trimmed;
  }
}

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
