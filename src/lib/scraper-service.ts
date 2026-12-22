import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { apiCatalog, customerApiKeys } from "./schema";
import {
  authenticateApiKey,
  chargeForRequest,
  enforceQuotas,
  GatewayError,
  recordUsage,
  resolveApi,
} from "./gateway";
import { ScrapeError, SCRAPER_USER_AGENT } from "./scraper";
import { scrapePage } from "./scrape-extract";
import { recordObservedResponse } from "./observed-responses";
import { resolveLimits, countToday, countThisMonth } from "./limits";

export const SCRAPER_SLUG = "web-scraper";

/**
 * Serves the WEB SCRAPER category.
 *
 * The request is authenticated with the customer's API key, checked against
 * their entitlement and limits, then executed server-side with SSRF
 * protection, robots.txt compliance, a response-size cap and a timeout.
 */
export async function handleScrapeRequest(request: Request) {
  const requestId = crypto.randomUUID();

  try {
    const headerKey =
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
      request.headers.get("x-api-key");

    const ctx = await authenticateApiKey(headerKey);
    const api = await resolveApi(SCRAPER_SLUG, ctx);
    await enforceQuotas(ctx, api);

    const url = new URL(request.url);
    const target = url.searchParams.get("url") ?? url.searchParams.get("target");
    const timeoutParam = Number(url.searchParams.get("timeout") ?? "0");
    const sizeParam = Number(url.searchParams.get("max_bytes") ?? "0");

    if (!target) {
      throw new GatewayError(
        "invalid_request",
        "The url query parameter is required.",
        400,
      );
    }

    const limits = await resolveLimits(api.id, ctx.customer.id, ctx.apiKey.id);
    const today = await countToday(api.id, ctx.customer.id);
    if (limits.dailyLimit > 0 && today >= limits.dailyLimit) {
      throw new GatewayError(
        "quota_exceeded",
        "Daily scraping limit reached for this key.",
        429,
      );
    }
    const month = await countThisMonth(api.id, ctx.customer.id);
    if (limits.monthlyLimit > 0 && month >= limits.monthlyLimit) {
      throw new GatewayError(
        "quota_exceeded",
        "Monthly scraping limit reached for this key.",
        429,
      );
    }

    const startedAt = Date.now();
    try {
      const page = await scrapePage(target, {
        timeoutMs: Number.isFinite(timeoutParam) && timeoutParam > 0 ? Math.min(timeoutParam, 30_000) : undefined,
        maxBytes: Number.isFinite(sizeParam) && sizeParam > 0 ? Math.min(sizeParam, 5_000_000) : undefined,
      });

      const balance = await chargeForRequest(ctx, api, `Web scrape — ${api.name}`);

      await recordUsage({
        ctx,
        api,
        statusCode: page.status,
        success: page.status < 400,
        durationMs: page.durationMs,
        creditsUsed: api.creditCost ?? 1,
        ipAddress: request.headers.get("x-forwarded-for") ?? null,
        userAgent: request.headers.get("user-agent") ?? null,
        metadata: { source: "web-scraper", target: page.finalUrl },
      });

      await recordObservedResponse({
        apiId: api.id,
        statusCode: page.status,
        contentType: "application/json",
        body: page,
        durationMs: page.durationMs,
        source: "live",
      });

      return NextResponse.json(
        {
          data: page,
          meta: {
            request_id: requestId,
            api: api.slug,
            user_agent: SCRAPER_USER_AGENT,
            credits_used: api.creditCost ?? 1,
            credits_remaining: balance,
            duration_ms: page.durationMs,
          },
        },
        {
          status: 200,
          headers: {
            "x-request-id": requestId,
            "x-credits-remaining": String(balance),
          },
        },
      );
    } catch (error) {
      await recordUsage({
        ctx,
        api,
        statusCode: error instanceof ScrapeError ? error.status : 500,
        success: false,
        durationMs: Date.now() - startedAt,
        creditsUsed: 0,
        errorCode: error instanceof ScrapeError ? error.code : "internal_error",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
        ipAddress: request.headers.get("x-forwarded-for") ?? null,
        userAgent: request.headers.get("user-agent") ?? null,
      });

      if (error instanceof ScrapeError) {
        throw new GatewayError(
          error.code === "blocked_host"
            ? "invalid_request"
            : error.code === "robots_denied"
              ? "api_not_allowed"
              : "provider_error",
          error.message,
          error.status,
        );
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: error.message,
            request_id: requestId,
          },
        },
        { status: error.status },
      );
    }
    console.error("[scraper] unexpected error", error);
    return NextResponse.json(
      {
        error: {
          code: "internal_error",
          message: "The scrape could not be completed.",
          request_id: requestId,
        },
      },
      { status: 500 },
    );
  }
}

/** Resolves the catalogue entry for the scraper, if it is published. */
export async function getScraperApi() {
  return db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.slug, SCRAPER_SLUG),
  });
}
