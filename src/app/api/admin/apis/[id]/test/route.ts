import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { callProvider } from "@/lib/gateway";

export const dynamic = "force-dynamic";

const testSchema = z.object({
  query: z.record(z.string(), z.string()).default({}),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("apis");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = testSchema.safeParse(body);
    const api = await db.query.apiCatalog.findFirst({
      where: eq(apiCatalog.id, id),
    });
    if (!api) {
      return NextResponse.json({ error: "API not found." }, { status: 404 });
    }

    const startedAt = Date.now();
    const result = await callProvider({
      api,
      method: api.httpMethod,
      query: parsed.success ? parsed.data.query : {},
      providerId: api.providerId,
      timeoutMs: 10_000,
    });

    return NextResponse.json({
      ok: true,
      durationMs: Date.now() - startedAt,
      status: result.status,
      body: result.body,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "GatewayError") {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 502 },
      );
    }
    return serverError(error);
  }
}
