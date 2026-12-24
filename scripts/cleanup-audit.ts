import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  apiKeyApiAccess,
  customerApiKeys,
  customerApiLimits,
} from "../src/lib/schema";

/**
 * Removes every temporary artefact created by the audit run:
 * audit API keys, their grants and the temporary quota overrides.
 */
async function main() {
  const keys = await db
    .select({ id: customerApiKeys.id, name: customerApiKeys.name })
    .from(customerApiKeys);

  const auditKeys = keys.filter((key) => key.name.startsWith("AUDIT "));
  for (const key of auditKeys) {
    await db
      .delete(apiKeyApiAccess)
      .where(eq(apiKeyApiAccess.apiKeyId, key.id));
    await db.delete(customerApiKeys).where(eq(customerApiKeys.id, key.id));
  }

  const limits = await db
    .select()
    .from(customerApiLimits)
    .where(eq(customerApiLimits.note, "AUDIT temporary quota-scope probe"));
  for (const limit of limits) {
    await db.delete(customerApiLimits).where(eq(customerApiLimits.id, limit.id));
  }

  console.log("audit_keys_removed=" + auditKeys.length);
  console.log("audit_overrides_removed=" + limits.length);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
