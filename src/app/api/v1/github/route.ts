import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGatewayRequest({
    slug: "github",
    request,
    query: { username: new URL(request.url).searchParams.get("username") ?? "" },
  });
}
