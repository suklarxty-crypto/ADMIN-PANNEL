import { NextResponse } from "next/server";
import {
  authenticateApiKey,
  callProvider,
  chargeForRequest,
  enforceQuotas,
  GatewayError,
  recordUsage,
  resolveApi,
} from "@/lib/gateway";
import { getMaintenance } from "@/lib/settings";
import { recordObservedResponse } from "@/lib/observed-responses";
import { detectContentKind } from "@/lib/response-schema";

export type GatewayRequest = {
  slug: string;
  request: Request;
  query?: Record<string, string>;
  body?: unknown;
  method?: string;
};

function errorResponse(error: unknown, requestId: string) {
  if (error instanceof GatewayError) {
    // Upstream failures keep their real status and body so the caller sees
    // exactly what the provider returned.
    const status = error.upstreamStatus ?? error.status;
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          request_id: requestId,
          upstream_status: error.upstreamStatus ?? null,
          upstream_body: error.upstreamBody ?? null,
        },
      },
      { status },
    );
  }
  console.error("[gateway] unexpected error", error);
  return NextResponse.json(
    {
      error: {
        code: "internal_error",
        message: "The request could not be completed.",
        request_id: requestId,
      },
    },
    { status: 500 },
  );
}

export async function handleGatewayRequest({
  slug,
  request,
  query: inputQuery,
  body,
  method,
}: GatewayRequest) {
  const requestId = crypto.randomUUID();

  try {
    const maintenance = await getMaintenance();
    if (maintenance.enabled) {
      const isAllowlisted = maintenance.allowlistPaths.some((path) =>
        slug.startsWith(path.replace("/api/v1", "")),
      );
      if (!isAllowlisted) {
        return NextResponse.json(
          {
            error: {
              code: "maintenance_mode",
              message:
                maintenance.endpointMessages[slug] ??
                maintenance.description,
              request_id: requestId,
            },
          },
          { status: 503 },
        );
      }
    }

    const headerKey =
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
      request.headers.get("x-api-key");

    const ctx = await authenticateApiKey(headerKey);
    const api = await resolveApi(slug, ctx);
    await enforceQuotas(ctx, api);

    const url = new URL(request.url);
    const query: Record<string, string> = { ...inputQuery };
    url.searchParams.forEach((value, key) => {
      if (query[key] === undefined) query[key] = value;
    });

    const startedAt = Date.now();
    let result;
    try {
      result = await callProvider({
        api,
        method: method ?? api.httpMethod,
        query,
        body,
        providerId: api.providerId,
      });
    } catch (error) {
      // A request the server rejected before it reached the upstream (for
      // example a missing required parameter) must not consume the customer
      // quota: no upstream request was made.
      const countsAgainstQuota =
        !(error instanceof GatewayError) || error.code !== "invalid_request";

      if (countsAgainstQuota) {
        await recordUsage({
          ctx,
          api,
          statusCode: error instanceof GatewayError ? error.status : 500,
          success: false,
          durationMs: Date.now() - startedAt,
          creditsUsed: 0,
          errorCode: error instanceof GatewayError ? error.code : "internal_error",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          ipAddress: request.headers.get("x-forwarded-for") ?? null,
          userAgent: request.headers.get("user-agent") ?? null,
        });
      }

      if (
        error instanceof GatewayError &&
        error.upstreamBody !== undefined
      ) {
        await recordObservedResponse({
          apiId: api.id,
          statusCode: error.upstreamStatus ?? error.status,
          contentType: error.upstreamContentType ?? null,
          body: error.upstreamBody,
          durationMs: Date.now() - startedAt,
          source: "live",
        });
      }

      throw error;
    }

    const balance = await chargeForRequest(
      ctx,
      api,
      `Consumption for ${api.name}`,
    );

    await recordUsage({
      ctx,
      api,
      statusCode: result.status,
      success: true,
      durationMs: result.durationMs,
      creditsUsed: api.creditCost ?? 1,
      ipAddress: request.headers.get("x-forwarded-for") ?? null,
      userAgent: request.headers.get("user-agent") ?? null,
    });

    await recordObservedResponse({
      apiId: api.id,
      statusCode: result.status,
      contentType: result.contentType,
      body: result.body,
      durationMs: result.durationMs,
      source: "live",
    });

    return NextResponse.json(
      {
        data: result.body,
        meta: {
          request_id: requestId,
          api: api.slug,
          status: result.status,
          content_type: result.contentType,
          content_kind: detectContentKind(result.contentType),
          credits_used: api.creditCost ?? 1,
          credits_remaining: balance,
          duration_ms: result.durationMs,
        },
      },
      {
        status: 200,
        headers: {
          "x-request-id": requestId,
          "x-credits-remaining": String(balance),
          "x-upstream-status": String(result.status),
        },
      },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
