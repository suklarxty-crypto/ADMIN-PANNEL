import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/brand";
import { listPublicApis } from "@/lib/catalog";

export const revalidate = 3600;

const PUBLIC_ROUTES: {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/api-catalog", priority: 0.9, changeFrequency: "daily" },
  { path: "/pricing", priority: 0.9, changeFrequency: "weekly" },
  { path: "/documentation", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
  { path: "/legal/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal/refund", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const routes: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((route) => ({
    url: `${base}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  try {
    const apis = await listPublicApis();
    const apiRoutes: MetadataRoute.Sitemap = apis.map((api) => ({
      url: `${base}/api-catalog/${api.slug}`,
      lastModified: api.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
    return [...routes, ...apiRoutes];
  } catch {
    return routes;
  }
}
