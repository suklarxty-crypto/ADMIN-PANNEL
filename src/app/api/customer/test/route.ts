import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog, customerApiKeys } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import {
  callProvider,
  chargeForRequest,
  enforceQuotas,
  GatewayError,
  recordUsage,
} from "@/lib/gateway";
import { resolveCustomerApis } from "@/lib/access";
import {
  detectContentKind,
  inferSchema,
  sanitizeSample,
} from "@/lib/response-schema";
import { recordObservedResponse } from "@/lib/observed-responses";
import { SCRAPER_SLUG } from "@/lib/scraper-service";
import { ScrapeError } from "@/lib/scraper";
import { scrapePage } from "@/lib/scrape-extract";

export const dynamic = "force-dynamic";

function describe(
  body: unknown,
  contentType: string | null,
  status: number,
  durationMs: number,
) {
  const kind = detectContentKind(contentType);
  const schema =
    kind === "json"
      ? inferSchema(body)
      : { fields: [], rootType: "string" as const, fieldCount: 0 };
  const sample =
    kind === "json"
      ? sanitizeSample(body)
      : String(body ?? "").slice(0, 500);
  const sizeBytes =
    typeof body === "string"
      ? Buffer.byteLength(body)
      : Buffer.byteLength(JSON.stringify(body ?? null));
  return { kind, schema, sample, sizeBytes, status, durationMs };
}

const testSchema = z.object({
  apiId: z.string().min(1),
  keyId: z.string().min(1),
  params: z.record(z.string(), z.string().max(2000)).default({}),
});

/**
 * Runs a real request through the gateway on behalf of the signed-in
 * customer. The raw API key is never exposed to the browser: the server
 * authenticates the session, checks the key belongs to the customer and
 * applies the same quotas, credits and usage logging as a normal call.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = testSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { apiId, keyId, params } = parsed.data;

    const [api] = await db
      .select()
      .from(apiCatalog)
      .where(eq(apiCatalog.id, apiId))
      .limit(1);
    if (!api) {
      return NextResponse.json({ error: "API not found." }, { status: 404 });
    }
    if (api.status !== "active") {
      return NextResponse.json(
        { error: "This API is not currently available." },
        { status: 409 },
      );
    }
    if (api.maintenanceMode) {
      return NextResponse.json(
        {
          error:
            api.maintenanceMessage ?? "This API is under maintenance.",
        },
        { status: 503 },
      );
    }

    const [key] = await db
      .select()
      .from(customerApiKeys)
      .where(
        and(
          eq(customerApiKeys.id, keyId),
          eq(customerApiKeys.userId, auth.session.userId),
        ),
      )
      .limit(1);
    if (!key) {
      return NextResponse.json(
        { error: "API key not found." },
        { status: 404 },
      );
    }
    if (key.status !== "active") {
      return NextResponse.json(
        { error: "This API key is not active." },
        { status: 403 },
      );
    }
    if (key.expiresAt && key.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This API key has expired." },
        { status: 403 },
      );
    }

    const access = await resolveCustomerApis(auth.session.userId);
    const entitlement = access.get(api.id);
    if (!entitlement?.hasAccess) {
      return NextResponse.json(
        {
          error:
            "Your plan or purchases do not include access to this API.",
        },
        { status: 403 },
      );
    }

    const ctx = {
      requestId: crypto.randomUUID(),
      apiKey: key,
      customer: {
        id: auth.session.userId,
        email: auth.session.email,
        name: auth.session.name,
      },
      api,
      allowedApiIds: new Set([api.id]),
    } as Parameters<typeof recordUsage>[0]["ctx"];

    await enforceQuotas(ctx, api);

    const startedAt = Date.now();
    try {
      // The Web Scraper is served by its own SSRF-protected pipeline rather
      // than a provider, so the tester must use the same path as the live
      // gateway instead of `callProvider`.
      const result =
        api.slug === SCRAPER_SLUG
          ? await (async () => {
              const target = params.url ?? params.target;
              if (!target) {
                throw new GatewayError(
                  "invalid_request",
                  "The url parameter is required.",
                  400,
                );
              }
              const page = await scrapePage(target, {
                timeoutMs: params.timeout
                  ? Math.min(Number(params.timeout), 30_000)
                  : undefined,
                maxBytes: params.max_bytes
                  ? Math.min(Number(params.max_bytes), 5_000_000)
                  : undefined,
              });
              return {
                body: page,
                contentType: "application/json",
                status: page.status,
                durationMs: page.durationMs,
              };
            })()
          : await callProvider({
              api,
              method: api.httpMethod,
              query: params,
              providerId: api.providerId,
            });

      const balance = await chargeForRequest(
        ctx,
        api,
        `API tester — ${api.name}`,
      );

      await recordUsage({
        ctx,
        api,
        statusCode: result.status,
        success: true,
        durationMs: result.durationMs,
        creditsUsed: api.creditCost ?? 1,
        metadata: { source: "api-tester" },
      });

      const info = describe(
        result.body,
        result.contentType,
        result.status,
        result.durationMs,
      );

      try {
        await recordObservedResponse({
          apiId: api.id,
          statusCode: result.status,
          contentType: result.contentType,
          body: result.body,
          durationMs: result.durationMs,
          source: "tester",
        });
      } catch (error) {
        console.error("[api-tester] could not record observed response", error);
      }

      return NextResponse.json({
        data: {
          ok: true,
          status: result.status,
          contentType: result.contentType,
          contentKind: info.kind,
          sizeBytes: info.sizeBytes,
          durationMs: result.durationMs,
          body: result.body,
          schema: info.schema.fields,
          sample: info.sample,
          creditsUsed: api.creditCost ?? 1,
          creditsRemaining: balance,
          requestId: ctx.requestId,
        },
      });
    } catch (error) {
      const normalized =
        error instanceof ScrapeError
          ? new GatewayError("provider_error", error.message, error.status)
          : error;
      const failed = normalized instanceof GatewayError ? normalized : null;
      await recordUsage({
        ctx,
        api,
        statusCode: failed?.upstreamStatus ?? failed?.status ?? 500,
        success: false,
        durationMs: Date.now() - startedAt,
        creditsUsed: 0,
        errorCode: failed?.code ?? "internal_error",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
        metadata: { source: "api-tester" },
      });

      if (failed?.upstreamStatus !== undefined) {
        const info = describe(
          failed.upstreamBody,
          failed.upstreamContentType ?? null,
          failed.upstreamStatus,
          Date.now() - startedAt,
        );
        try {
          await recordObservedResponse({
            apiId: api.id,
            statusCode: failed.upstreamStatus,
            contentType: failed.upstreamContentType ?? null,
            body: failed.upstreamBody,
            durationMs: info.durationMs,
            source: "tester",
          });
        } catch (recordError) {
          console.error("[api-tester] could not record observed response", recordError);
        }
        return NextResponse.json(
          {
            data: {
              ok: false,
              status: failed.upstreamStatus,
              contentType: failed.upstreamContentType ?? null,
              contentKind: info.kind,
              sizeBytes: info.sizeBytes,
              durationMs: info.durationMs,
              body: failed.upstreamBody,
              schema: info.schema.fields,
              sample: info.sample,
              creditsUsed: 0,
              requestId: ctx.requestId,
              errorCode: failed.code,
            },
            error: failed.message,
          },
          { status: failed.upstreamStatus },
        );
      }

      throw normalized;
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return serverError(error);
  }
}
