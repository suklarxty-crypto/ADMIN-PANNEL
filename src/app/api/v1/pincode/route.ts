import { handleGatewayRequest } from "@/lib/gateway-handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGatewayRequest({
    slug: "pincode",
    request,
    query: { postcode: new URL(request.url).searchParams.get("pincode") ?? "" },
  });
}
