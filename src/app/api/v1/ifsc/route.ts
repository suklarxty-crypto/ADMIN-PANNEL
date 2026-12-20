import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGatewayRequest({
    slug: "ifsc",
    request,
    query: { ifsc: new URL(request.url).searchParams.get("ifsc") ?? "" },
  });
}
