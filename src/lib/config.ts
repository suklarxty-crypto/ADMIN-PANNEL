export function dailyLimit(): number {
  const parsed = Number.parseInt(process.env.VEHICLE_DAILY_LIMIT ?? "1000", 10);
  if (!Number.isFinite(parsed)) return 1000;
  return Math.min(5000, Math.max(100, parsed));
}

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return `https://${production}`;
  const deployment = process.env.VERCEL_URL?.trim();
  if (deployment) return `https://${deployment}`;
  return "http://localhost:4000";
}

export const SITE_URL = resolveSiteUrl();
