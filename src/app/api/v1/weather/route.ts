import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGatewayRequest({
    slug: "weather",
    request,
    query: {
      latitude: new URL(request.url).searchParams.get("lat") ?? "",
      longitude: new URL(request.url).searchParams.get("lon") ?? "",
    },
  });
}
