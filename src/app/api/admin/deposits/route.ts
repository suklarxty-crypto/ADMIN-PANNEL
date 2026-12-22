import { NextResponse } from "next/server";
import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { walletDeposits, user } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import { approveDeposit, rejectDeposit } from "@/lib/wallet";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const listSchema = z.object({
  status: z.enum(["all", "pending", "approved", "rejected"]).default("pending"),
});

const reviewSchema = z.object({
  depositId: z.string().min(1),
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional().nullable(),
});

/** Lists UPI deposit requests for the payment admin. */
export async function GET(request: Request) {
  const auth = await requireModuleApi("deposits");
  if (auth.response) return auth.response;

  try {
    const url = new URL(request.url);
    const parsed = listSchema.safeParse({
      status: url.searchParams.get("status") ?? "pending",
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid filter." }, { status: 422 });
    }

    const conditions = [];
    if (parsed.data.status !== "all") {
      conditions.push(eq(walletDeposits.status, parsed.data.status));
    }

    const rows = await db
      .select({
        id: walletDeposits.id,
        amount: walletDeposits.amount,
        currency: walletDeposits.currency,
        method: walletDeposits.method,
        utr: walletDeposits.utr,
        referenceId: walletDeposits.referenceId,
        payerName: walletDeposits.payerName,
        note: walletDeposits.note,
        status: walletDeposits.status,
        adminNote: walletDeposits.adminNote,
        hasScreenshot: walletDeposits.screenshotPath,
        creditedAt: walletDeposits.creditedAt,
        createdAt: walletDeposits.createdAt,
        customerName: user.name,
        customerEmail: user.email,
      })
      .from(walletDeposits)
      .innerJoin(user, eq(user.id, walletDeposits.userId))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(walletDeposits.createdAt))
      .limit(200);

    return NextResponse.json({
      data: rows.map((row) => ({
        ...row,
        hasScreenshot: Boolean(row.hasScreenshot),
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}

/**
 * Approves or rejects a deposit. Approval credits the wallet exactly once;
 * a repeated request is rejected by the deposit status.
 */
export async function POST(request: Request) {
  const auth = await requireModuleApi("deposits");
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid review request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { depositId, action, note } = parsed.data;

    const result =
      action === "approve"
        ? await approveDeposit({
            depositId,
            adminId: auth.session.userId,
            adminNote: note ?? null,
          })
        : await rejectDeposit({
            depositId,
            adminId: auth.session.userId,
            adminNote: note ?? null,
          });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: result.status });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: `wallet.deposit_${action}`,
      entity: "wallet_deposits",
      entityId: depositId,
      metadata: { note: note ?? null },
      severity: action === "approve" ? "warning" : "info",
    });

    return NextResponse.json({
      data: { deposit: result.deposit, balance: result.balance },
    });
  } catch (error) {
    return serverError(error);
  }
}
