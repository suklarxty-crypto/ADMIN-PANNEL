import { and, desc, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "./db";
import {
  apiCatalog,
  apiKeyApiAccess,
  apiProviders,
  apiUsageLogs,
  customerApiAccess,
  customerApiKeys,
  planApiAccess,
  providerCredentials,
  subscriptions,
  user,
} from "./schema";
import { hashApiKey, isApiKeyFormat } from "./api-keys";
import { decryptSecret } from "./crypto";
import { checkRateLimit } from "./rate-limit";
import { countToday, countThisMonth, resolveLimits } from "./limits";
import { deductCredits } from "./credits";

export type GatewayErrorCode =
  | "missing_api_key"
  | "invalid_api_key"
  | "key_revoked"
  | "key_expired"
  | "account_suspended"
  | "subscription_required"
  | "api_not_allowed"
  | "api_disabled"
  | "api_maintenance"
  | "rate_limit_exceeded"
  | "quota_exceeded"
  | "insufficient_credits"
  | "provider_not_configured"
  | "provider_error"
  | "upstream_timeout"
  | "invalid_request";

export class GatewayError extends Error {
  constructor(
    public code: GatewayErrorCode,
    message: string,
    public status = 400,
    public upstreamStatus?: number,
    public upstreamBody?: unknown,
    public upstreamContentType?: string,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

export type GatewayContext = {
  requestId: string;
  apiKey: typeof customerApiKeys.$inferSelect;
  customer: typeof user.$inferSelect;
  api: typeof apiCatalog.$inferSelect;
  allowedApiIds: Set<string> | null;
};

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^\[?::1\]?$/,
  /^\[?fc[0-9a-f]{2}:/i,
  /^\[?fe80:/i,
  /\.internal$/i,
  /\.local$/i,
];

export function isPrivateHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "");
  return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host));
}

/** Blocks SSRF: the upstream host must match the provider's registered base URL. */
export function assertAllowedUpstream(url: string, providerBaseUrl: string) {
  let parsed: URL;
  let base: URL;
  try {
    parsed = new URL(url);
    base = new URL(providerBaseUrl);
  } catch {
    throw new GatewayError("provider_error", "Invalid upstream URL.", 500);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new GatewayError("provider_error", "Unsupported protocol.", 500);
  }
  if (isPrivateHost(parsed.hostname)) {
    throw new GatewayError(
      "provider_error",
      "Upstream host resolves to a private network address.",
      500,
    );
  }
  const sameHost = parsed.hostname === base.hostname;
  const basePath = base.pathname.replace(/\/$/, "");
  const withinBase = basePath === "" || parsed.pathname.startsWith(basePath);
  if (!sameHost || !withinBase) {
    throw new GatewayError(
      "provider_error",
      "Upstream URL is not allowlisted for this provider.",
      500,
    );
  }
}

async function loadAllowedApiIdsForKey(
  keyId: string,
  customerId: string,
): Promise<Set<string> | null> {
  const explicit = await db
    .select({ apiId: apiKeyApiAccess.apiId })
    .from(apiKeyApiAccess)
    .where(eq(apiKeyApiAccess.apiKeyId, keyId));
  if (explicit.length > 0) return new Set(explicit.map((r) => r.apiId));

  const allowed = new Set<string>();

  const granted = await db
    .select({ apiId: customerApiAccess.apiId })
    .from(customerApiAccess)
    .where(eq(customerApiAccess.userId, customerId));
  for (const row of granted) allowed.add(row.apiId);

  const subs = await db
    .select({ planId: subscriptions.planId })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, customerId),
        eq(subscriptions.status, "active"),
        gt(subscriptions.currentPeriodEnd, new Date()),
      ),
    );

  const planIds = subs.map((s) => s.planId);
  if (planIds.length > 0) {
    const planAccess = await db
      .select({ apiId: planApiAccess.apiId })
      .from(planApiAccess)
      .where(inArray(planApiAccess.planId, planIds));
    for (const row of planAccess) allowed.add(row.apiId);
  }

  if (allowed.size === 0) return null;
  return allowed;
}

export async function authenticateApiKey(
  rawKey: string | null,
): Promise<GatewayContext> {
  if (!rawKey) {
    throw new GatewayError("missing_api_key", "Missing API key.", 401);
  }
  if (!isApiKeyFormat(rawKey)) {
    throw new GatewayError("invalid_api_key", "Malformed API key.", 401);
  }

  const hash = hashApiKey(rawKey);
  const record = await db.query.customerApiKeys.findFirst({
    where: eq(customerApiKeys.keyHash, hash),
  });
  if (!record) {
    throw new GatewayError("invalid_api_key", "Invalid API key.", 401);
  }
  if (record.status === "revoked") {
    throw new GatewayError("key_revoked", "This API key has been revoked.", 403);
  }
  if (record.status === "disabled") {
    throw new GatewayError("key_revoked", "This API key is disabled.", 403);
  }
  if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
    throw new GatewayError("key_expired", "This API key has expired.", 403);
  }

  const customer = await db.query.user.findFirst({
    where: eq(user.id, record.userId),
  });
  if (!customer) {
    throw new GatewayError("invalid_api_key", "Invalid API key.", 401);
  }
  if (customer.banned) {
    throw new GatewayError(
      "account_suspended",
      customer.banReason ?? "This account has been suspended.",
      403,
    );
  }

  const allowedApiIds = await loadAllowedApiIdsForKey(record.id, customer.id);

  return {
    requestId: crypto.randomUUID(),
    apiKey: record,
    customer,
    api: undefined as never,
    allowedApiIds,
  };
}

export async function resolveApi(slug: string, ctx: GatewayContext) {
  const api = await db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.slug, slug),
  });
  if (!api) {
    throw new GatewayError("invalid_request", "Unknown API endpoint.", 404);
  }
  if (api.status === "disabled" || api.status === "deprecated") {
    throw new GatewayError("api_disabled", "This API is not currently available.", 403);
  }
  if (api.maintenanceMode) {
    throw new GatewayError(
      "api_maintenance",
      api.maintenanceMessage ?? "This API is under maintenance.",
      503,
    );
  }
  if (ctx.allowedApiIds === null) {
    throw new GatewayError(
      "subscription_required",
      "An active subscription is required to access this API.",
      403,
    );
  }
  if (!ctx.allowedApiIds.has(api.id)) {
    throw new GatewayError(
      "api_not_allowed",
      "Your plan or key does not include access to this API.",
      403,
    );
  }
  return api;
}

export async function enforceQuotas(
  ctx: GatewayContext,
  api: typeof apiCatalog.$inferSelect,
) {
  const key = ctx.apiKey;

  // The effective limits come from the same resolver the dashboard and the
  // Live Tester use: customer override → API key quota → pricing row →
  // catalogue defaults. The server is the only authority.
  const limits = await resolveLimits(api.id, ctx.customer.id, key.id);

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  // A quota that comes from the key itself (`monthlyQuota` on the key) is a
  // budget for the whole key, so every request the key makes counts towards
  // it. A quota that comes from the customer override, the pricing row or the
  // catalogue is granted per API and must therefore only count the requests
  // this key made for this API.
  const keyScoped = limits.source === "key";

  const [keyUsage] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(apiUsageLogs)
    .where(
      and(
        eq(apiUsageLogs.apiKeyId, key.id),
        gte(apiUsageLogs.createdAt, monthStart),
        ...(keyScoped ? [] : [eq(apiUsageLogs.apiId, api.id)]),
      ),
    );

  if (limits.requestQuota > 0 && (keyUsage?.count ?? 0) >= limits.requestQuota) {
    throw new GatewayError(
      "quota_exceeded",
      keyScoped
        ? "Monthly quota for this API key has been reached."
        : "Monthly quota for this API has been reached.",
      429,
    );
  }

  // The daily and monthly limits are granted per customer and per API.
  if (limits.dailyLimit > 0) {
    const today = await countToday(api.id, ctx.customer.id);
    if (today >= limits.dailyLimit) {
      throw new GatewayError(
        "quota_exceeded",
        "Daily request limit reached for this API.",
        429,
      );
    }
  }

  if (limits.monthlyLimit > 0) {
    const month = await countThisMonth(api.id, ctx.customer.id);
    if (month >= limits.monthlyLimit) {
      throw new GatewayError(
        "quota_exceeded",
        "Monthly request limit reached for this API.",
        429,
      );
    }
  }

  const rate = await checkRateLimit(
    "apikey:minute",
    key.id,
    key.rateLimitPerMinute ?? api.rateLimitPerMinute,
    "minute",
  );
  if (!rate.allowed) {
    throw new GatewayError(
      "rate_limit_exceeded",
      "Rate limit exceeded. Please slow down.",
      429,
    );
  }
}

export type ProviderCallResult = {
  status: number;
  body: unknown;
  contentType: string;
  durationMs: number;
};

/**
 * A parameter declared by a catalogue entry.
 *
 * `name` is the name the customer uses, `upstream` is the name the provider
 * expects (it defaults to `name`), `aliases` are additional accepted public
 * names and `default` is used when the customer omits an optional parameter.
 */
export type ApiParamSpec = {
  name: string;
  type?: string;
  required?: boolean;
  description?: string;
  upstream?: string;
  aliases?: string[];
  default?: string;
};

type CatalogApi = {
  endpoint: string;
  requiredParams: unknown;
  optionalParams: unknown;
};

function parseParamSpecs(value: unknown): ApiParamSpec[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is ApiParamSpec =>
        !!entry && typeof entry === "object" && typeof (entry as ApiParamSpec).name === "string",
    )
    .map((entry) => ({
      ...entry,
      aliases: Array.isArray(entry.aliases) ? entry.aliases : undefined,
    }));
}

/** Every placeholder used by the endpoint template, in order of appearance. */
export function endpointPlaceholders(endpoint: string) {
  return [...endpoint.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((match) => match[1]);
}

export type ResolvedApiParams = {
  /** Query string parameters that are forwarded to the upstream. */
  query: Record<string, string>;
  /** Values that fill the `{placeholder}` slots of the endpoint template. */
  template: Record<string, string>;
  /** Required parameters the customer did not supply. */
  missing: string[];
};

/**
 * Validates the customer request against the catalogue contract and maps the
 * public parameter names onto the names the upstream provider expects.
 *
 * The catalogue is the source of truth: unknown parameters are not forwarded,
 * required parameters must be present and the upstream only ever sees the
 * parameter names the catalogue declares.
 */
export function resolveApiParams(
  api: CatalogApi,
  query: Record<string, string>,
  body?: unknown,
): ResolvedApiParams {
  const required = parseParamSpecs(api.requiredParams).map((spec) => ({
    ...spec,
    required: spec.required !== false,
  }));
  const optional = parseParamSpecs(api.optionalParams).map((spec) => ({
    ...spec,
    required: false,
  }));
  const specs = [...required, ...optional];

  const bodyRecord =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;

  const placeholders = endpointPlaceholders(api.endpoint);
  const placeholderSet = new Set(placeholders.map((name) => name.toLowerCase()));

  const upstreamQuery: Record<string, string> = {};
  const template: Record<string, string> = {};
  const missing: string[] = [];

  const pick = (names: string[]) => {
    for (const name of names) {
      const fromQuery = query[name];
      if (fromQuery !== undefined && fromQuery !== "") return fromQuery;
      const fromBody = bodyRecord?.[name];
      if (fromBody !== undefined && fromBody !== null && fromBody !== "") {
        return String(fromBody);
      }
    }
    return undefined;
  };

  for (const spec of specs) {
    const names = [spec.name, ...(spec.aliases ?? [])];
    const upstreamName = spec.upstream ?? spec.name;
    let value = pick(names);
    if (value === undefined && spec.default !== undefined) value = spec.default;

    if (value === undefined) {
      if (spec.required) missing.push(spec.name);
      continue;
    }

    const placeholder = placeholders.find(
      (name) =>
        name.toLowerCase() === spec.name.toLowerCase() ||
        name.toLowerCase() === upstreamName.toLowerCase(),
    );
    if (placeholder) {
      template[placeholder] = value;
      continue;
    }

    upstreamQuery[upstreamName] = value;
  }

  // A placeholder that no declared parameter covers is a catalogue error.
  for (const placeholder of placeholders) {
    const lowered = placeholder.toLowerCase();
    if (lowered === "api_key" || lowered === "key" || lowered === "apikey") continue;
    if (template[placeholder] === undefined) {
      missing.push(placeholder);
    }
  }

  return { query: upstreamQuery, template, missing };
}

/**
 * Upstream endpoints may embed values in the path, for example
 * `/api/profile/key={api_key}/username={username}`.
 * `{name}` placeholders are filled from the request query, `{api_key}` and
 * `{key}` from the provider credential. Unknown placeholders are rejected so a
 * misconfigured catalog entry can never silently call the wrong upstream path.
 */
export function resolveEndpointTemplate(
  endpoint: string,
  query: Record<string, string>,
  credentialValues: Map<string, string>,
): string {
  if (!endpoint.includes("{")) return endpoint;

  const secret =
    credentialValues.get("API_KEY") ?? credentialValues.get("KEY") ?? "";
  // A secret is only required when the path itself carries one. Templates such
  // as `/users/{username}` are filled with customer input only.
  const needsSecret = endpointPlaceholders(endpoint).some((name) => {
    const lowered = name.toLowerCase();
    return lowered === "api_key" || lowered === "key" || lowered === "apikey";
  });
  if (needsSecret && !secret) {
    throw new GatewayError(
      "provider_not_configured",
      "No API key is stored for this provider. Add it in Provider Secrets.",
      503,
    );
  }

  return endpoint.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, name: string) => {
    const lowered = name.toLowerCase();
    if (lowered === "api_key" || lowered === "key" || lowered === "apikey") {
      return encodeURIComponent(secret);
    }
    const value = query[name] ?? query[lowered];
    if (value === undefined) {
      throw new GatewayError(
        "invalid_request",
        `Missing required path parameter "${name}".`,
        400,
      );
    }
    return encodeURIComponent(value);
  });
}

export async function callProvider(params: {
  api: typeof apiCatalog.$inferSelect;
  method: string;
  query: Record<string, string>;
  body?: unknown;
  providerId: string | null;
  timeoutMs?: number;
}): Promise<ProviderCallResult> {
  const { api, method, query, body } = params;

  const provider = params.providerId
    ? await db.query.apiProviders.findFirst({
        where: eq(apiProviders.id, params.providerId),
      })
    : null;

  if (params.providerId && (!provider || provider.status !== "active")) {
    throw new GatewayError(
      "provider_not_configured",
      "The upstream provider is unavailable.",
      503,
    );
  }

  // The provider row owns the upstream host: script providers resolve their
  // base URL from the operator supplied environment variable at seed time.
  const baseUrl = provider?.baseUrl ?? api.baseUrl ?? null;
  if (!baseUrl) {
    throw new GatewayError(
      "provider_not_configured",
      "This API has no upstream base URL configured.",
      503,
    );
  }

  const credentials = provider
    ? await db
        .select()
        .from(providerCredentials)
        .where(eq(providerCredentials.providerId, provider.id))
    : [];

  const needsCredential =
    api.authType !== "none" ||
    endpointPlaceholders(api.endpoint).some((name) => {
      const lowered = name.toLowerCase();
      return lowered === "api_key" || lowered === "key" || lowered === "apikey";
    });

  if (needsCredential && credentials.length === 0) {
    throw new GatewayError(
      "provider_not_configured",
      provider
        ? `No credentials are stored for provider "${provider.name}". Add them in Provider Secrets.`
        : "No upstream credentials are configured for this API. Add them in Provider Secrets.",
      503,
    );
  }

  const headers: Record<string, string> = {
    accept: "application/json",
    // Several public upstreams (Nominatim, Wikipedia) reject requests that do
    // not identify themselves.
    "user-agent": "ANSH-AFT-API-Pannel/1.0 (+https://ansh-aft.test)",
  };
  const credentialValues = new Map<string, string>();
  for (const credential of credentials) {
    const value = decryptSecret(credential.encryptedValue);
    const rawKey = credential.key.trim();
    const upper = rawKey.toUpperCase();
    credentialValues.set(upper, value);
    credentialValues.set(rawKey, value);
    const suffix = upper.includes(".")
      ? upper.slice(upper.lastIndexOf(".") + 1)
      : upper;
    // The bare suffix is also registered so a `{api_key}` path placeholder can
    // be filled from a credential stored as `vehicle.api_key`.
    if (!credentialValues.has(suffix)) credentialValues.set(suffix, value);
    switch (suffix) {
      case "API_KEY":
        headers["x-api-key"] = value;
        break;
      case "AUTHORIZATION":
      case "TOKEN":
        headers.authorization = value.startsWith("Bearer ")
          ? value
          : `Bearer ${value}`;
        break;
      case "HEADER":
        headers[credential.hint ?? "x-provider-key"] = value;
        break;
      default:
        headers[suffix.replace(/-/g, "_")] = value;
    }
  }

  const resolved = resolveApiParams(api, query, body);
  if (resolved.missing.length > 0) {
    throw new GatewayError(
      "invalid_request",
      `Missing required parameter${resolved.missing.length > 1 ? "s" : ""}: ${resolved.missing.join(", ")}.`,
      400,
    );
  }

  const templateValues = new Map<string, string>(
    Object.entries(resolved.template),
  );
  for (const [key, value] of Object.entries(query)) {
    if (!templateValues.has(key)) templateValues.set(key, value);
  }

  const target = new URL(
    `${baseUrl.replace(/\/$/, "")}${resolveEndpointTemplate(
      api.endpoint,
      Object.fromEntries(templateValues),
      credentialValues,
    )}`,
  );
  for (const [key, value] of Object.entries(resolved.query)) {
    target.searchParams.set(key, value);
  }
  // Upstreams that expect the secret in the query string instead of a header.
  if (provider?.authMethod === "query_key") {
    const secret =
      credentialValues.get("API_KEY") ?? credentialValues.get("KEY") ?? "";
    target.searchParams.set("key", secret);
  }
  assertAllowedUpstream(target.toString(), baseUrl);

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? 15_000,
  );
  const startedAt = Date.now();

  try {
    const response = await fetch(target, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });

    const durationMs = Date.now() - startedAt;
    const text = await response.text();
    const contentType = response.headers.get("content-type") ?? "text/plain";
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      /* keep raw text */
    }

    if (!response.ok) {
      if (provider) {
        await db
          .update(apiProviders)
          .set({ lastError: `HTTP ${response.status}`, lastTestedAt: new Date() })
          .where(eq(apiProviders.id, provider.id));
      }
      // The upstream status and body are preserved so the client and the
      // documentation see the real error instead of a generic failure.
      throw new GatewayError(
        "provider_error",
        `Upstream provider returned ${response.status}.`,
        response.status,
        response.status,
        parsed,
        contentType,
      );
    }

    if (provider) {
      await db
        .update(apiProviders)
        .set({ lastError: null, lastTestedAt: new Date(), lastSuccessAt: new Date() })
        .where(eq(apiProviders.id, provider.id));
    }

    return { status: response.status, body: parsed, contentType, durationMs };
  } catch (error) {
    if (error instanceof GatewayError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GatewayError(
        "upstream_timeout",
        "The upstream provider timed out.",
        504,
      );
    }
    throw new GatewayError(
      "provider_error",
      "Could not reach the upstream provider.",
      502,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function recordUsage(params: {
  ctx: GatewayContext;
  api: typeof apiCatalog.$inferSelect;
  statusCode: number;
  success: boolean;
  durationMs: number;
  creditsUsed: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
}) {
  await db.insert(apiUsageLogs).values({
    id: crypto.randomUUID(),
    requestId: params.ctx.requestId,
    userId: params.ctx.customer.id,
    apiKeyId: params.ctx.apiKey.id,
    apiId: params.api.id,
    apiSlug: params.api.slug,
    endpoint: params.api.endpoint,
    httpMethod: params.api.httpMethod,
    statusCode: params.statusCode,
    success: params.success,
    durationMs: params.durationMs,
    creditsUsed: params.creditsUsed,
    errorCode: params.errorCode ?? null,
    errorMessage: params.errorMessage ?? null,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
    metadata: params.metadata ?? null,
  });

  await db
    .update(customerApiKeys)
    .set({ lastUsedAt: new Date(), lastUsedIp: params.ipAddress ?? null })
    .where(eq(customerApiKeys.id, params.ctx.apiKey.id));
}

export async function chargeForRequest(
  ctx: GatewayContext,
  api: typeof apiCatalog.$inferSelect,
  reason: string,
) {
  const cost = api.creditCost ?? 1;
  const result = await deductCredits(ctx.customer.id, cost, {
    apiId: api.id,
    reason,
  });
  if (!result.ok) {
    throw new GatewayError(
      "insufficient_credits",
      "You do not have enough credits for this request.",
      402,
    );
  }
  return result.balance;
}

export async function latestUsageForUser(userId: string, limit = 20) {
  return db
    .select()
    .from(apiUsageLogs)
    .where(eq(apiUsageLogs.userId, userId))
    .orderBy(desc(apiUsageLogs.createdAt))
    .limit(limit);
}

export async function monthlyUsageForUser(userId: string) {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  return db
    .select()
    .from(apiUsageLogs)
    .where(and(eq(apiUsageLogs.userId, userId), gte(apiUsageLogs.createdAt, start)))
    .orderBy(apiUsageLogs.createdAt);
}

export { lt };
