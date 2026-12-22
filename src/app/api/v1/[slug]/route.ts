import { handleGatewayRequest } from "@/lib/gateway-handler";
import { SCRAPER_SLUG, handleScrapeRequest } from "@/lib/scraper-service";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (slug === SCRAPER_SLUG) return handleScrapeRequest(request);
  return handleGatewayRequest({ slug, request });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (slug === SCRAPER_SLUG) return handleScrapeRequest(request);
  const body = await request.json().catch(() => ({}));
  return handleGatewayRequest({ slug, request, body, method: "POST" });
}
