import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { apiProviders, providerCredentials } from "./schema";
import { decryptSecret, encryptSecret, secretHint } from "./crypto";

export async function listProviders() {
  return db.query.apiProviders.findMany({
    orderBy: (t, { asc }) => [asc(t.name)],
  });
}

export async function listProviderCredentials(providerId: string) {
  return db
    .select()
    .from(providerCredentials)
    .where(eq(providerCredentials.providerId, providerId));
}

/** Returns credentials decrypted for server-side use only. */
export async function resolveProviderCredentials(
  providerId: string,
): Promise<Record<string, string>> {
  const rows = await listProviderCredentials(providerId);
  const result: Record<string, string> = {};
  for (const row of rows) {
    try {
      result[row.key] = decryptSecret(row.encryptedValue);
    } catch {
      result[row.key] = "";
    }
  }
  return result;
}

/** Returns credentials safe for the UI: hints only, never plaintext. */
export async function listProviderCredentialHints(providerId: string) {
  const rows = await listProviderCredentials(providerId);
  return rows.map((row) => ({
    id: row.id,
    key: row.key,
    hint: row.hint ?? secretHintMasked(row),
    updatedAt: row.updatedAt,
  }));
}

function secretHintMasked(row: { encryptedValue: string }) {
  // Fallback for rows stored before a hint was captured: the identifier is
  // derived from the secret itself, never from the ciphertext.
  try {
    return secretHint(decryptSecret(row.encryptedValue));
  } catch {
    return "••••";
  }
}

export async function upsertProviderCredential(input: {
  providerId: string;
  key: string;
  value: string;
  hint?: string | null;
}) {
  const current = await db
    .select()
    .from(providerCredentials)
    .where(
      and(
        eq(providerCredentials.providerId, input.providerId),
        eq(providerCredentials.key, input.key),
      ),
    )
    .limit(1);

  const encryptedValue = encryptSecret(input.value);

  if (current[0]) {
    const [updated] = await db
      .update(providerCredentials)
      .set({
        encryptedValue,
        hint: input.hint ?? secretHint(input.value),
        updatedAt: new Date(),
      })
      .where(eq(providerCredentials.id, current[0].id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(providerCredentials)
    .values({
      id: crypto.randomUUID(),
      providerId: input.providerId,
      key: input.key,
      encryptedValue,
      hint: input.hint ?? secretHint(input.value),
    })
    .returning();
  return created;
}

export async function testProviderConnection(providerId: string) {
  const provider = await db.query.apiProviders.findFirst({
    where: eq(apiProviders.id, providerId),
  });
  if (!provider) {
    return { ok: false, message: "Provider not found." };
  }

  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(provider.baseUrl, {
      method: "HEAD",
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    const durationMs = Date.now() - startedAt;
    const ok = response.status < 500;
    await db
      .update(apiProviders)
      .set({
        lastTestedAt: new Date(),
        lastSuccessAt: ok ? new Date() : provider.lastSuccessAt,
        lastError: ok ? null : `HTTP ${response.status}`,
        status: ok ? provider.status : "error",
      })
      .where(eq(apiProviders.id, provider.id));
    return {
      ok,
      message: ok
        ? `Provider reachable in ${durationMs}ms (HTTP ${response.status}).`
        : `Provider responded with HTTP ${response.status}.`,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown connection error";
    await db
      .update(apiProviders)
      .set({ lastTestedAt: new Date(), lastError: message, status: "error" })
      .where(eq(apiProviders.id, provider.id));
    return { ok: false, message: `Could not reach provider: ${message}` };
  }
}
