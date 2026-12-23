import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./db";
import {
  apiCatalog,
  apiCategories,
  planApiAccess,
  plans,
  type ApiCatalogItem,
} from "./schema";
import { computePlanPricing, type BillingInterval } from "./pricing";

export type PublicApi = ApiCatalogItem & {
  features: string[];
  useCases: string[];
  plans: {
    id: string;
    name: string;
    slug: string;
    tier: string;
    currency: string;
    amount: number;
    originalAmount: number;
    discountPercent: number;
    durationDays: number;
    requestQuota: number;
    credits: number;
    isPopular: boolean;
  }[];
  startingPrice: number;
  currency: string;
};

const VISIBLE_STATUSES = ["active"];

function normalizeList(value: unknown): string[] {
  return Array.isArray(value) ? (value as string[]) : [];
}

/**
 * Public catalog data. Only active, publicly visible APIs are returned and no
 * provider credentials or internal identifiers are exposed.
 */
export async function listPublicApis(options?: {
  category?: string;
  search?: string;
  sort?: string;
}): Promise<PublicApi[]> {
  const rows = await db
    .select()
    .from(apiCatalog)
    .where(
      and(
        inArray(apiCatalog.status, VISIBLE_STATUSES),
        eq(apiCatalog.visibility, "public"),
        options?.category && options.category !== "all"
          ? eq(apiCatalog.category, options.category)
          : undefined,
        options?.search
          ? sql`lower(${apiCatalog.name}) like ${`%${options.search.toLowerCase()}%`} or lower(${apiCatalog.description}) like ${`%${options.search.toLowerCase()}%`} or lower(${apiCatalog.category}) like ${`%${options.search.toLowerCase()}%`}`
          : undefined,
      ),
    );

  const apiIds = rows.map((row) => row.id);
  const access =
    apiIds.length === 0
      ? []
      : await db
          .select({
            apiId: planApiAccess.apiId,
            planId: planApiAccess.planId,
          })
          .from(planApiAccess)
          .where(inArray(planApiAccess.apiId, apiIds));

  const planRows = access.length
    ? await db
        .select()
        .from(plans)
        .where(
          and(
            inArray(
              plans.id,
              [...new Set(access.map((a) => a.planId))],
            ),
            eq(plans.status, "active"),
          ),
        )
    : [];

  const planById = new Map(planRows.map((p) => [p.id, p]));

  const mapped: PublicApi[] = rows.map((row) => {
    const planIds = access.filter((a) => a.apiId === row.id).map((a) => a.planId);
    const rowPlans = planIds
      .map((id) => planById.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((plan) => {
        const pricing = computePlanPricing(plan, "monthly");
        return {
          id: plan.id,
          name: plan.name,
          slug: plan.slug,
          tier: plan.tier,
          currency: plan.currency,
          amount: pricing.finalAmount,
          originalAmount: pricing.originalAmount,
          discountPercent: pricing.planDiscountPercent,
          durationDays: pricing.durationDays,
          requestQuota: plan.requestQuota,
          credits: plan.credits,
          isPopular: plan.isPopular,
        };
      })
      .sort((a, b) => a.amount - b.amount);

    const startingPrice =
      planRows.length > 0
        ? Math.min(...rowPlans.map((p) => p.amount), row.creditCost * 100)
        : row.creditCost * 100;

    return {
      ...row,
      features: normalizeList(row.features),
      useCases: normalizeList(row.useCases),
      plans: rowPlans,
      startingPrice,
      currency: rowPlans[0]?.currency ?? "USD",
    };
  });

  const sort = options?.sort ?? "popular";
  return mapped.sort((a, b) => {
    if (sort === "price_low") return a.startingPrice - b.startingPrice;
    if (sort === "price_high") return b.startingPrice - a.startingPrice;
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "quota") return b.monthlyQuota - a.monthlyQuota;
    return b.monthlyQuota - a.monthlyQuota;
  });
}

export async function getPublicApi(slug: string): Promise<PublicApi | null> {
  const row = await db.query.apiCatalog.findFirst({
    where: eq(apiCatalog.slug, slug),
  });
  if (!row || row.status !== "active" || row.visibility !== "public") return null;

  const all = await listPublicApis();
  return all.find((api) => api.slug === slug) ?? null;
}

export async function listCatalogCategories() {
  const [rows, categories] = await Promise.all([
    db
      .select({
        category: apiCatalog.category,
        count: sql<number>`count(*)::int`,
      })
      .from(apiCatalog)
      .where(
        and(inArray(apiCatalog.status, VISIBLE_STATUSES), eq(apiCatalog.visibility, "public")),
      )
      .groupBy(apiCatalog.category)
      .orderBy(asc(apiCatalog.category)),
    db
      .select()
      .from(apiCategories)
      .where(eq(apiCategories.status, "active"))
      .orderBy(asc(apiCategories.sortOrder), asc(apiCategories.name)),
  ]);

  const byName = new Map(rows.map((row) => [row.category.toLowerCase(), row]));
  const merged = categories.map((category) => ({
    category: category.name,
    count: byName.get(category.name.toLowerCase())?.count ?? 0,
  }));

  for (const row of rows) {
    if (!merged.some((entry) => entry.category.toLowerCase() === row.category.toLowerCase())) {
      merged.push({ category: row.category, count: row.count });
    }
  }

  return merged;
}

export type CatalogSummary = {
  totalApis: number;
  totalCategories: number;
  totalProviders: number;
  totalPlans: number;
};

export async function getCatalogSummary(
  interval: BillingInterval = "monthly",
): Promise<CatalogSummary> {
  const [apis] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(apiCatalog)
    .where(and(inArray(apiCatalog.status, VISIBLE_STATUSES), eq(apiCatalog.visibility, "public")));

  const [categories] = await db
    .select({ count: sql<number>`count(distinct ${apiCatalog.category})::int` })
    .from(apiCatalog)
    .where(and(inArray(apiCatalog.status, VISIBLE_STATUSES), eq(apiCatalog.visibility, "public")));

  const [providers] = await db
    .select({ count: sql<number>`count(distinct ${apiCatalog.providerId})::int` })
    .from(apiCatalog)
    .where(and(inArray(apiCatalog.status, VISIBLE_STATUSES), eq(apiCatalog.visibility, "public")));

  const [planCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(plans)
    .where(eq(plans.status, "active"));

  return {
    totalApis: apis?.count ?? 0,
    totalCategories: categories?.count ?? 0,
    totalProviders: providers?.count ?? 0,
    totalPlans: planCount?.count ?? 0,
  };
}
