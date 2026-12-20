import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return handleGatewayRequest({
    slug: "image-generation",
    request,
    method: "POST",
    body,
  });
}
