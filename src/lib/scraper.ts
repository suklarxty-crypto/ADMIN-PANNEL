import dns from "node:dns/promises";
import net from "node:net";
import { isPrivateHost } from "./gateway";

export class ScrapeError extends Error {
  constructor(
    public code:
      | "invalid_url"
      | "blocked_host"
      | "dns_failed"
      | "robots_denied"
      | "timeout"
      | "too_large"
      | "unsupported_scheme"
      | "fetch_failed"
      | "too_many_redirects",
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "ScrapeError";
  }
}

const ALLOWED_SCHEMES = new Set(["http:", "https:"]);

/** Cloud metadata endpoints and other names that must never be resolved. */
const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
  "169.254.169.254",
]);

function isPrivateAddress(address: string) {
  if (net.isIPv4(address)) {
    const parts = address.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(address)) {
    const normalized = address.toLowerCase();
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("fe80")) return true;
    // IPv4-mapped IPv6 (::ffff:127.0.0.1)
    const mapped = normalized.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return false;
  }
  return false;
}

/**
 * Validates a target URL and resolves its DNS records, rejecting anything
 * that points at a private, loopback or link-local address.
 */
export async function assertScrapeTarget(rawUrl: string) {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ScrapeError("invalid_url", "Enter a valid URL.");
  }

  if (!ALLOWED_SCHEMES.has(parsed.protocol)) {
    throw new ScrapeError(
      "unsupported_scheme",
      "Only http and https URLs can be fetched.",
    );
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host) || isPrivateHost(host)) {
    throw new ScrapeError(
      "blocked_host",
      "This host is not allowed for scraping.",
      403,
    );
  }

  if (net.isIP(host)) {
    if (isPrivateAddress(host)) {
      throw new ScrapeError(
        "blocked_host",
        "This address is not allowed for scraping.",
        403,
      );
    }
    return parsed;
  }

  let records: { address: string }[];
  try {
    records = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new ScrapeError(
      "dns_failed",
      `Could not resolve ${host}.`,
      502,
    );
  }

  if (records.length === 0) {
    throw new ScrapeError("dns_failed", `Could not resolve ${host}.`, 502);
  }

  for (const record of records) {
    if (isPrivateAddress(record.address)) {
      throw new ScrapeError(
        "blocked_host",
        "This host resolves to a private network address.",
        403,
      );
    }
  }

  return parsed;
}

export type RobotsRules = {
  disallow: string[];
  allow: string[];
  crawlDelay: number | null;
};

const robotsCache = new Map<string, { rules: RobotsRules; expiresAt: number }>();

/** Parses the subset of robots.txt this service needs. */
export function parseRobots(text: string): RobotsRules {
  const rules: RobotsRules = { disallow: [], allow: [], crawlDelay: null };
  let applies = false;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;
    const [rawKey, ...rest] = line.split(":");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(":").trim();

    if (key === "user-agent") {
      applies = value === "*" || /ansh|aft|scraper/i.test(value);
      continue;
    }
    if (!applies) continue;

    if (key === "disallow" && value) rules.disallow.push(value);
    else if (key === "allow" && value) rules.allow.push(value);
    else if (key === "crawl-delay") {
      const delay = Number(value);
      if (Number.isFinite(delay)) rules.crawlDelay = delay;
    }
  }

  return rules;
}

/** Fetches and caches the robots.txt of an origin. */
export async function loadRobots(origin: string): Promise<RobotsRules> {
  const cached = robotsCache.get(origin);
  if (cached && cached.expiresAt > Date.now()) return cached.rules;

  const empty: RobotsRules = { disallow: [], allow: [], crawlDelay: null };
  try {
    const response = await fetch(`${origin}/robots.txt`, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": SCRAPER_USER_AGENT },
    });
    if (!response.ok) {
      robotsCache.set(origin, { rules: empty, expiresAt: Date.now() + 60 * 60 * 1000 });
      return empty;
    }
    const rules = parseRobots(await response.text());
    robotsCache.set(origin, { rules, expiresAt: Date.now() + 60 * 60 * 1000 });
    return rules;
  } catch {
    robotsCache.set(origin, { rules: empty, expiresAt: Date.now() + 60 * 60 * 1000 });
    return empty;
  }
}

export const SCRAPER_USER_AGENT =
  "ANSH-AFT-API-Pannel-Scraper/1.0 (+https://ansh-aft.example; contact: support@ansh-aft.example)";

/** Longest robots.txt path pattern that matches the path. */
function matchesPattern(pattern: string, path: string) {
  if (pattern === "") return false;
  if (!pattern.includes("*") && !pattern.includes("$")) {
    return path.startsWith(pattern);
  }
  const regex = new RegExp(
    `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")}`,
  );
  return regex.test(path);
}

/** True when robots.txt forbids the given path for our user agent. */
export function isPathAllowed(rules: RobotsRules, path: string) {
  let allowed = true;
  for (const pattern of rules.allow) {
    if (matchesPattern(pattern, path)) return true;
  }
  for (const pattern of rules.disallow) {
    if (matchesPattern(pattern, path)) {
      allowed = false;
      break;
    }
  }
  return allowed;
}

export type ScrapeOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  respectRobots?: boolean;
};

export type RawFetch = {
  url: string;
  status: number;
  contentType: string;
  body: string;
  durationMs: number;
  sizeBytes: number;
  finalUrl: string;
};

/**
 * Fetches a public page with SSRF protection, redirect validation, a
 * response-size cap and a hard timeout.
 */
export async function fetchPublicPage(
  rawUrl: string,
  options: ScrapeOptions = {},
): Promise<RawFetch> {
  const timeoutMs = options.timeoutMs ?? 15000;
  const maxBytes = options.maxBytes ?? 1_500_000;
  const maxRedirects = 3;

  let current = rawUrl;
  const started = Date.now();

  for (let redirect = 0; redirect <= maxRedirects; redirect++) {
    const parsed = await assertScrapeTarget(current);

    if (options.respectRobots !== false) {
      const rules = await loadRobots(parsed.origin);
      if (!isPathAllowed(rules, parsed.pathname + parsed.search)) {
        throw new ScrapeError(
          "robots_denied",
          "robots.txt does not allow this path to be crawled.",
          451,
        );
      }
    }

    let response: Response;
    try {
      response = await fetch(parsed.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "user-agent": SCRAPER_USER_AGENT,
          accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5",
        },
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new ScrapeError("timeout", "The page took too long to respond.", 504);
      }
      throw new ScrapeError("fetch_failed", "Could not reach the page.", 502);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new ScrapeError("fetch_failed", "The page returned an empty redirect.", 502);
      }
      current = new URL(location, parsed).toString();
      continue;
    }

    const contentType = response.headers.get("content-type") ?? "";
    const declaredLength = Number(response.headers.get("content-length") ?? "0");
    if (declaredLength > maxBytes) {
      throw new ScrapeError(
        "too_large",
        `The response exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
        413,
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new ScrapeError(
        "too_large",
        `The response exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
        413,
      );
    }

    return {
      url: parsed.toString(),
      finalUrl: current,
      status: response.status,
      contentType,
      body: buffer.toString("utf8"),
      sizeBytes: buffer.byteLength,
      durationMs: Date.now() - started,
    };
  }

  throw new ScrapeError("too_many_redirects", "Too many redirects.", 502);
}
