import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserApi, serverError } from "@/lib/api";
import { purchaseWithWallet } from "@/lib/purchases";

export const dynamic = "force-dynamic";

const schema = z
  .object({
    apiId: z.string().min(1).optional(),
    planId: z.string().min(1).optional(),
    billingInterval: z.enum(["monthly", "annual", "custom"]).default("monthly"),
    apiKeyName: z.string().trim().min(1).max(80).optional(),
  })
  .refine((value) => value.apiId || value.planId, {
    message: "Provide either a planId or an apiId.",
    path: ["planId"],
  });

/**
 * Buys an API or plan with the wallet balance.
 *
 * The amount is always resolved from the database, the wallet debit is
 * atomic, and an insufficient balance is rejected before anything is
 * provisioned.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid purchase request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const result = await purchaseWithWallet({
      userId: auth.session.userId,
      apiId: parsed.data.apiId,
      planId: parsed.data.planId,
      billingInterval: parsed.data.billingInterval,
      apiKeyName: parsed.data.apiKeyName,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: result.status });
    }

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
