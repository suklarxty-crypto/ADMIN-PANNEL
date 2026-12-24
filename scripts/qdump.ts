import "dotenv/config";
import { db } from "../src/lib/db";
import { apiCatalog } from "../src/lib/schema";
async function main(){
  const apis = await db.query.apiCatalog.findMany();
  for (const a of apis.slice(0,8)) console.log(a.slug, "monthlyQuota=", a.monthlyQuota, "dailyLimit=", (a as { dailyLimit?: number }).dailyLimit);
  const small = apis.filter(a=>a.monthlyQuota && a.monthlyQuota>0).sort((x,y)=>x.monthlyQuota!-y.monthlyQuota!).slice(0,5);
  for (const a of small) console.log("SMALL", a.id, a.slug, a.monthlyQuota);
  process.exit(0);
}
main();
