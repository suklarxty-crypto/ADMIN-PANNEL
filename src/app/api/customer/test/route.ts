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

export const dynamic = "force-dynamic";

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
      const result = await callProvider({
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

      return NextResponse.json({
        data: {
          status: result.status,
          durationMs: result.durationMs,
          body: result.body,
          creditsUsed: api.creditCost ?? 1,
          creditsRemaining: balance,
          requestId: ctx.requestId,
        },
      });
    } catch (error) {
      await recordUsage({
        ctx,
        api,
        statusCode: error instanceof GatewayError ? error.status : 500,
        success: false,
        durationMs: Date.now() - startedAt,
        creditsUsed: 0,
        errorCode: error instanceof GatewayError ? error.code : "internal_error",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
        metadata: { source: "api-tester" },
      });
      throw error;
    }
  } catch (error) {
    return serverError(error);
  }
}
