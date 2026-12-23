import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { walletDeposits } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Streams a deposit screenshot to an authorised admin. The deposit ID is
 * checked against the module permission; screenshots are never publicly
 * addressable.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireModuleApi("deposits");
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const deposit = await db.query.walletDeposits.findFirst({
      where: eq(walletDeposits.id, id),
    });
    if (!deposit?.screenshotPath) {
      return NextResponse.json({ error: "No screenshot for this deposit." }, { status: 404 });
    }

    if (deposit.screenshotPath.startsWith("data:")) {
      const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(
        deposit.screenshotPath,
      );
      if (!match) {
        return NextResponse.json({ error: "Unsupported screenshot." }, { status: 415 });
      }
      return new NextResponse(Buffer.from(match[2], "base64"), {
        headers: {
          "Content-Type": match[1],
          "Cache-Control": "private, no-store",
          "Content-Disposition": "inline",
        },
      });
    }

    const { isStorageConfigured, getBucket } = await import("@/lib/firebase-storage");
    if (!isStorageConfigured()) {
      return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
    }
    const [contents] = await getBucket().file(deposit.screenshotPath).download();
    const [metadata] = await getBucket().file(deposit.screenshotPath).getMetadata();
    return new NextResponse(new Uint8Array(contents), {
      headers: {
        "Content-Type": metadata.contentType ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
