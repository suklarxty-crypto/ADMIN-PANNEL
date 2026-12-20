import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return handleGatewayRequest({ slug, request });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const body = await request.json().catch(() => ({}));
  return handleGatewayRequest({ slug, request, body, method: "POST" });
}
