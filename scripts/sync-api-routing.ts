import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { apiCatalog, apiProviders } from "../src/lib/schema";
import { ROUTING, ROUTING_PROVIDERS } from "../src/lib/api-routing";

/**
 * Applies the verified upstream routing to the catalogue.
 *
 * It is idempotent and safe to run against a live database:
 *   - missing provider rows are created
 *   - every catalogue entry is pointed at its provider, path template and
 *     parameter contract
 *
 * Usage: npm run api:route:sync
 */
async function main() {
  let providersCreated = 0;
  for (const provider of ROUTING_PROVIDERS) {
    const existing = await db.query.apiProviders.findFirst({
      where: eq(apiProviders.id, provider.id),
    });
    if (existing) continue;
    await db.insert(apiProviders).values({
      id: provider.id,
      name: provider.name,
      type: "http",
      baseUrl: provider.baseUrl,
      credentialReference: provider.credentialReference ?? null,
      authMethod: provider.authMethod ?? (provider.credentialReference ? "header" : "none"),
      status: "active",
    });
    providersCreated += 1;
  }

  const apis = await db.query.apiCatalog.findMany();
  let apisUpdated = 0;
  for (const api of apis) {
    const routing = ROUTING[api.slug];
    if (!routing) continue;

    const provider = routing.providerId
      ? await db.query.apiProviders.findFirst({
          where: eq(apiProviders.id, routing.providerId),
        })
      : null;

    const baseUrl = provider?.baseUrl ?? routing.baseUrl;

    await db
      .update(apiCatalog)
      .set({
        providerId: routing.providerId,
        baseUrl,
        endpoint: routing.endpoint,
        requiredParams: routing.requiredParams ?? [],
        optionalParams: routing.optionalParams ?? [],
        ...(routing.requestExample
          ? { requestExample: routing.requestExample }
          : {}),
        ...(routing.responseExample
          ? { responseExample: routing.responseExample }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(apiCatalog.id, api.id));
    apisUpdated += 1;
  }

  console.log(`providers created: ${providersCreated}`);
  console.log(`apis routed: ${apisUpdated}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
