import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  apiCatalog,
  apiKeyApiAccess,
  customerApiKeys,
  customerApiLimits,
} from "../src/lib/schema";
import { generateApiKey } from "../src/lib/api-keys";

const USER_ID = "ByOIbqnFxvS2xpjj7ULFFjn71w6EfGaD";

async function main() {
  const countries = await db.query.apiCatalog.findFirst({
    where: (t, { eq }) => eq(t.slug, "countries"),
  });
  const currencies = await db.query.apiCatalog.findFirst({
    where: (t, { eq }) => eq(t.slug, "currencies"),
  });

  // Temporary per-API customer override: 1 request for `countries` only.
  await db.insert(customerApiLimits).values({
    id: crypto.randomUUID(),
    userId: USER_ID,
    apiId: countries!.id,
    requestQuota: 1,
    monthlyLimit: 0,
    dailyLimit: 0,
    note: "AUDIT temporary quota-scope probe",
  });

  // Key with no own quota so the customer override wins.
  const key = generateApiKey("live");
  const id = crypto.randomUUID();
  await db.insert(customerApiKeys).values({
    id,
    userId: USER_ID,
    name: "AUDIT quota-scope key (temporary)",
    prefix: key.prefix,
    keyHash: key.hash,
    status: "active",
    rateLimitPerMinute: 60,
    monthlyQuota: null,
  });
  await db.insert(apiKeyApiAccess).values([
    { id: crypto.randomUUID(), apiKeyId: id, apiId: countries!.id },
    { id: crypto.randomUUID(), apiKeyId: id, apiId: currencies!.id },
  ]);

  console.log("SCOPE_KEY=" + key.raw);
  console.log("SCOPE_ID=" + id);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
