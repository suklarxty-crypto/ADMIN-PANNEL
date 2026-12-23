import crypto from "node:crypto";
import { db } from "./db";
import { apiObservedResponses } from "./schema";
import {
  detectContentKind,
  inferSchema,
  redactText,
  sanitizeSample,
  type ContentKind,
} from "./response-schema";

/**
 * Stores what an upstream actually returned so the documentation is built
 * from observed responses. The stored sample is sanitized: personal data and
 * credentials never reach a table that the public documentation reads.
 */
export async function recordObservedResponse(params: {
  apiId: string;
  statusCode: number;
  contentType: string | null;
  body: unknown;
  durationMs: number;
  source: "live" | "admin-test" | "tester";
  isPublic?: boolean;
}) {
  const contentKind: ContentKind = detectContentKind(params.contentType);
  const isJson = contentKind === "json";
  const payload = isJson ? params.body : { text: redactText(String(params.body ?? "")) };

  const schema = isJson
    ? inferSchema(params.body)
    : { fields: [], rootType: "string" as const, fieldCount: 0 };

  const sample = isJson
    ? sanitizeSample(params.body)
    : { text: redactText(String(params.body ?? "")).slice(0, 500) };

  await db.insert(apiObservedResponses).values({
    id: crypto.randomUUID(),
    apiId: params.apiId,
    statusCode: params.statusCode,
    contentType: params.contentType,
    contentKind,
    responseSchema: schema.fields,
    sample,
    fieldCount: schema.fieldCount,
    durationMs: params.durationMs,
    source: params.source,
    isPublic: params.isPublic ?? true,
  });
}

/**
 * The most recent observed response for an API, used as the documented
 * response example.
 */
export async function latestObservedResponse(apiId: string) {
  const rows = await db.query.apiObservedResponses.findMany({
    where: (t, { eq, and }) =>
      and(eq(t.apiId, apiId), eq(t.isPublic, true)),
    orderBy: (t, { desc }) => [desc(t.capturedAt)],
    limit: 1,
  });
  return rows[0] ?? null;
}
