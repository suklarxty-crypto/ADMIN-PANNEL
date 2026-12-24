import "dotenv/config";
import { db } from "../src/lib/db";
import { apiObservedResponses } from "../src/lib/schema";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const SECRETISH = /(sk_live|ghp_|AIza|xox[baprs]-|ansh_live_[A-Za-z0-9_-]{20,})/;
const RAWPHONE = /["']?\+?\d[\d\s-]{9,14}\d["']?/;

async function main() {
  const rows = await db.select().from(apiObservedResponses);
  let leakedEmail = 0;
  let leakedSecret = 0;
  let leakedPhone = 0;
  let biggest = 0;
  for (const row of rows) {
    const text = JSON.stringify(row.sample ?? {});
    if (EMAIL.test(text)) leakedEmail += 1;
    if (SECRETISH.test(text)) leakedSecret += 1;
    if (RAWPHONE.test(text)) leakedPhone += 1;
    biggest = Math.max(biggest, text.length);
  }
  console.log("observed_rows=" + rows.length);
  console.log("rows_with_email=" + leakedEmail);
  console.log("rows_with_secret=" + leakedSecret);
  console.log("rows_with_phone=" + leakedPhone);
  console.log("largest_sample_bytes=" + biggest);
  const byApi = new Map<string, number>();
  for (const row of rows) byApi.set(row.apiId, (byApi.get(row.apiId) ?? 0) + 1);
  console.log("distinct_apis_with_observations=" + byApi.size);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
