import "dotenv/config";
import crypto from "node:crypto";
import { db } from "../src/lib/db";
import { apiCatalog, apiKeyApiAccess, customerApiKeys } from "../src/lib/schema";
import { generateApiKey } from "../src/lib/api-keys";
import { eq, inArray } from "drizzle-orm";

const USER_ID = "ByOIbqnFxvS2xpjj7ULFFjn71w6EfGaD";

async function main() {
  const key = generateApiKey("live");
  const id = crypto.randomUUID();
  await db.insert(customerApiKeys).values({
    id,
    userId: USER_ID,
    name: "AUDIT live-test key (temporary)",
    prefix: key.prefix,
    keyHash: key.hash,
    status: "active",
    rateLimitPerMinute: 120,
    monthlyQuota: 100000,
  });

  const apis = await db.select({ id: apiCatalog.id }).from(apiCatalog);  await db.insert(apiKeyApiAccess).values(
    apis.map((a) => ({ id: crypto.randomUUID(), apiKeyId: id, apiId: a.id })),
  );

  const existing = await db
    .select()
    .from(customerApiKeys)
    .where(eq(customerApiKeys.name, "AUDIT live-test key (temporary)"));
  console.log("KEY_ID=" + id);
  console.log("KEY_PREFIX=" + key.prefix);
  console.log("RAW=" + key.raw);
  console.log("ACCESS_COUNT=" + apis.length);
  void existing;
  void inArray;
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
