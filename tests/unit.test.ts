import { describe, expect, it, beforeAll } from "vitest";

process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY ?? "dGVzdC1rZXktZm9yLXVuaXQtdGVzdC0zMi1ieXRlcyE=";
process.env.API_KEY_PEPPER =
  process.env.API_KEY_PEPPER ?? "test-pepper-value-please-change-me";

beforeAll(() => {
  process.env.ENCRYPTION_KEY =
    "dGVzdC1rZXktZm9yLXVuaXQtdGVzdC0zMi1ieXRlcyE=";
  process.env.API_KEY_PEPPER = "test-pepper-value-please-change-me";
});

const { encryptSecret, decryptSecret, secretHint, hmacSha256, safeEqual } =
  await import("@/lib/crypto");
const { generateApiKey, hashApiKey, isApiKeyFormat } = await import(
  "@/lib/api-keys"
);
const { isPrivateHost, assertAllowedUpstream, resolveEndpointTemplate } =
  await import("@/lib/gateway");
const { computePlanPricing, intervalDays } = await import("@/lib/pricing");

describe("crypto", () => {
  it("round-trips a secret through AES-256-GCM", () => {
    const secret = "super-secret-provider-key";
    const payload = encryptSecret(secret);
    expect(payload).toMatch(/^v1\./);
    expect(payload).not.toContain(secret);
    expect(decryptSecret(payload)).toBe(secret);
  });

  it("produces a different ciphertext each time", () => {
    const a = encryptSecret("same");
    const b = encryptSecret("same");
    expect(a).not.toBe(b);
    expect(decryptSecret(a)).toBe(decryptSecret(b));
  });

  it("rejects a tampered payload", () => {
    const payload = encryptSecret("value");
    const parts = payload.split(".");
    parts[3] = `${parts[3]}x`;
    expect(() => decryptSecret(parts.join("."))).toThrow();
  });

  it("rejects malformed payloads", () => {
    expect(() => decryptSecret("nope")).toThrow();
  });

  it("masks secrets with a hint", () => {
    expect(secretHint("abcdefghijkl")).toBe("abcd••••ijkl");
    expect(secretHint("short")).toBe("••••");
  });

  it("hashes with HMAC-SHA-256 deterministically", () => {
    const hash = hmacSha256("value");
    expect(hash).toHaveLength(64);
    expect(hash).toBe(hmacSha256("value"));
    expect(hash).not.toBe(hmacSha256("value2"));
  });

  it("compares safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("api keys", () => {
  it("generates a prefixed key that hashes and validates", () => {
    const key = generateApiKey("live");
    expect(key.raw.startsWith("ansh_live_")).toBe(true);
    expect(key.hash).toHaveLength(64);
    expect(isApiKeyFormat(key.raw)).toBe(true);
    expect(hashApiKey(key.raw)).toBe(key.hash);
    expect(key.prefix.startsWith("ansh_live_")).toBe(true);
  });

  it("generates test-mode keys", () => {
    const key = generateApiKey("test");
    expect(key.raw.startsWith("ansh_test_")).toBe(true);
    expect(isApiKeyFormat(key.raw)).toBe(true);
  });

  it("rejects malformed keys", () => {
    expect(isApiKeyFormat("")).toBe(false);
    expect(isApiKeyFormat("ansh_live_short")).toBe(false);
    expect(isApiKeyFormat("nope_aaaaaaaaaaaaaaaaaaaaaaaa")).toBe(false);
  });

  it("produces unique keys", () => {
    expect(generateApiKey().raw).not.toBe(generateApiKey().raw);
  });
});

describe("ssrf protection", () => {
  it("detects private hosts", () => {
    for (const host of [
      "localhost",
      "127.0.0.1",
      "10.1.2.3",
      "192.168.0.1",
      "172.16.0.1",
      "169.254.169.254",
      "::1",
      "service.internal",
      "printer.local",
    ]) {
      expect(isPrivateHost(host)).toBe(true);
    }
  });

  it("allows public hosts", () => {
    for (const host of ["api.example.com", "8.8.8.8", "cloudflare.com"]) {
      expect(isPrivateHost(host)).toBe(false);
    }
  });

  it("allows only urls under the provider base url", () => {
    expect(() =>
      assertAllowedUpstream("https://api.example.com/v1/weather", "https://api.example.com"),
    ).not.toThrow();
    expect(() =>
      assertAllowedUpstream("https://evil.com/v1/weather", "https://api.example.com"),
    ).toThrow();
    expect(() =>
      assertAllowedUpstream("https://api.example.com/other", "https://api.example.com/v1"),
    ).toThrow();
    expect(() =>
      assertAllowedUpstream("ftp://api.example.com/v1", "https://api.example.com"),
    ).toThrow();
  });
});

describe("endpoint templates", () => {
  it("returns the endpoint untouched when it has no placeholders", () => {
    expect(
      resolveEndpointTemplate("/lookup", { uid: "1" }, new Map()),
    ).toBe("/lookup");
  });

  it("fills query placeholders", () => {
    expect(
      resolveEndpointTemplate(
        "/lookup/{uid}",
        { uid: "abc" },
        new Map([["API_KEY", "secret"]]),
      ),
    ).toBe("/lookup/abc");
  });

  it("fills the credential placeholder", () => {
    expect(
      resolveEndpointTemplate(
        "/api/profile/key={api_key}/username={username}",
        { username: "someone" },
        new Map([["API_KEY", "secret"]]),
      ),
    ).toBe("/api/profile/key=secret/username=someone");
  });

  it("rejects unknown placeholders", () => {
    expect(() =>
      resolveEndpointTemplate("/scan/{registration_number}", {}, new Map([["API_KEY", "s"]])),
    ).toThrow(/registration_number/);
  });

  it("requires a credential when one is referenced", () => {
    expect(() =>
      resolveEndpointTemplate("/api/vahan/key={key}/num={n}", { n: "1" }, new Map()),
    ).toThrow(/Provider Secrets/);
  });
});

describe("pricing", () => {
  const plan = {
    id: "plan_pro",
    name: "Pro",
    slug: "pro",
    tier: "pro",
    currency: "USD",
    priceMonthly: 19900,
    priceAnnual: 199000,
    priceCustom: 59900,
    discountPercent: 10,
    credits: 1000,
    requestQuota: 10000,
    features: [],
    isPopular: true,
    durationDays: 90,
  } as never;

  it("computes the monthly price with the plan discount", () => {
    const pricing = computePlanPricing(plan, "monthly");
    expect(pricing.originalAmount).toBe(19900);
    expect(pricing.discountAmount).toBe(1990);
    expect(pricing.finalAmount).toBe(17910);
    expect(pricing.durationDays).toBe(30);
  });

  it("uses the annual and custom prices", () => {
    expect(computePlanPricing(plan, "annual").finalAmount).toBe(179100);
    expect(computePlanPricing(plan, "custom").finalAmount).toBe(53910);
  });

  it("derives duration from the interval", () => {
    expect(intervalDays("monthly")).toBe(30);
    expect(intervalDays("annual")).toBe(365);
    expect(intervalDays("custom", plan)).toBe(90);
  });

  it("never returns a negative price", () => {
    const steep = { ...(plan as object), discountPercent: 150 } as never;
    expect(computePlanPricing(steep, "monthly").finalAmount).toBe(0);
  });
});
