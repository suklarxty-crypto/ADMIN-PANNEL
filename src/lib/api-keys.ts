import crypto from "node:crypto";
import { hmacSha256 } from "./crypto";

export const API_KEY_PREFIX = "ansh_live_";
export const API_KEY_TEST_PREFIX = "ansh_test_";

export type GeneratedApiKey = {
  raw: string;
  hash: string;
  prefix: string;
};

/**
 * Generates a cryptographically random API key.
 * Only the HMAC-SHA-256 hash is stored; the raw value is shown exactly once.
 */
export function generateApiKey(mode: "live" | "test" = "live"): GeneratedApiKey {
  const prefix = mode === "live" ? API_KEY_PREFIX : API_KEY_TEST_PREFIX;
  const secret = crypto.randomBytes(32).toString("base64url");
  const raw = `${prefix}${secret}`;
  return {
    raw,
    hash: hashApiKey(raw),
    prefix: raw.slice(0, prefix.length + 6),
  };
}

export function hashApiKey(raw: string): string {
  return hmacSha256(raw.trim());
}

export function isApiKeyFormat(raw: string): boolean {
  return /^(ansh_live|ansh_test|zcloud_live|zcloud_test)_[A-Za-z0-9_-]{20,}$/.test(raw.trim());
}
