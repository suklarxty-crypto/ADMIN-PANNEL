import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserApi, serverError } from "@/lib/api";
import { submitDeposit } from "@/lib/wallet";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;

const schema = z.object({
  amount: z.number().int().positive(),
  utr: z.string().trim().min(6).max(80),
  payerName: z.string().trim().max(120).optional().nullable(),
  referenceId: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  screenshot: z
    .string()
    .max(Math.ceil(MAX_SCREENSHOT_BYTES * 1.4))
    .optional()
    .nullable(),
});

/**
 * Submits a manual UPI deposit request.
 *
 * The wallet is not credited here: a payment admin verifies the transfer and
 * approves it. Duplicate UTR references are rejected by a unique index, so a
 * customer can never submit the same payment twice.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid deposit request.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { amount, utr, payerName, referenceId, note, screenshot } = parsed.data;

    let screenshotPath: string | null = null;
    if (screenshot) {
      const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(screenshot);
      if (!match) {
        return NextResponse.json(
          { error: "The payment screenshot must be a PNG, JPEG or WebP image." },
          { status: 422 },
        );
      }
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.byteLength > MAX_SCREENSHOT_BYTES) {
        return NextResponse.json(
          { error: "The screenshot must be smaller than 4 MB." },
          { status: 413 },
        );
      }
      screenshotPath = `deposits/${auth.session.userId}/${Date.now()}-${utr.toUpperCase()}.${match[1].split("/")[1]}`;

      const { isStorageConfigured, uploadStorageFile } = await import(
        "@/lib/firebase-storage"
      );
      if (isStorageConfigured()) {
        await uploadStorageFile(screenshotPath, buffer, match[1], {
          category: "deposit",
          uploadedBy: auth.session.userId,
          utr: utr.toUpperCase(),
        });
      } else {
        // Without Firebase Storage the screenshot is kept as a data URL on the
        // deposit record so the admin can still verify it.
        screenshotPath = `data:${match[1]};base64,${buffer.toString("base64")}`;
      }
    }

    const result = await submitDeposit({
      userId: auth.session.userId,
      amount,
      utr,
      payerName: payerName ?? null,
      referenceId: referenceId ?? null,
      note: note ?? null,
      screenshotPath,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: result.status });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "wallet.deposit_submit",
      entity: "wallet_deposits",
      entityId: result.deposit.id,
      metadata: { amount, utr: utr.toUpperCase() },
    });

    return NextResponse.json({ data: result.deposit }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
