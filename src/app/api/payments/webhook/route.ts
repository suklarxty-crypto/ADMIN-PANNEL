import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { orders, payments } from "@/lib/schema";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const payloadSchema = z.object({
  event: z.enum(["payment.succeeded", "payment.failed", "payment.refunded"]),
  orderId: z.string().min(1),
  providerReference: z.string().optional(),
  amount: z.number().int().min(0).optional(),
});

function verifySignature(raw: string, signature: string | null): boolean {
  const secret = process.env.PAYMENT_PROVIDER_SECRET;
  if (!secret) return false;
  if (!signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(raw)
    .digest("hex");
  const provided = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (provided.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(provided, expectedBuffer);
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-zenith-signature");

  if (!verifySignature(raw, signature)) {
    await writeAudit({
      action: "payment.webhook.rejected",
      entity: "payments",
      severity: "critical",
      metadata: { reason: "invalid signature" },
    });
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 },
    );
  }

  let parsed: z.infer<typeof payloadSchema>;
  try {
    parsed = payloadSchema.parse(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 422 });
  }

  const order = await db.query.orders.findFirst({
    where: eq(orders.id, parsed.orderId),
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const statusMap = {
    "payment.succeeded": "paid",
    "payment.failed": "failed",
    "payment.refunded": "refunded",
  } as const;

  const status = statusMap[parsed.event];

  await db
    .update(payments)
    .set({
      status,
      providerReference: parsed.providerReference ?? null,
      amount: parsed.amount ?? order.amount,
      signature,
      payload: JSON.parse(raw),
      updatedAt: new Date(),
    })
    .where(eq(payments.orderId, order.id));

  await db
    .update(orders)
    .set({
      paymentStatus: status,
      orderStatus: status === "paid" ? "completed" : order.orderStatus,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id));

  await notify({
    userId: order.userId,
    title:
      status === "paid"
        ? "Payment confirmed"
        : status === "failed"
          ? "Payment failed"
          : "Payment refunded",
    body: `Order ${order.orderNumber} is now ${status}.`,
    type: status === "paid" ? "success" : status === "failed" ? "error" : "warning",
  });

  await writeAudit({
    action: `payment.webhook.${parsed.event}`,
    entity: "orders",
    entityId: order.id,
    severity: status === "paid" ? "info" : "warning",
  });

  return NextResponse.json({ ok: true, status });
}
