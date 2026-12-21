import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import {
  isStorageConfigured,
  uploadStorageFile,
} from "@/lib/firebase-storage";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp"];

const schema = z.object({
  data: z.string().min(32).max(Math.ceil(MAX_BYTES * 1.4)),
});

/**
 * Stores the customer profile picture. When Firebase Storage is configured the
 * file is uploaded there; otherwise the image is stored as a data URL on the
 * user record so the feature still works without external setup.
 */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid image payload.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(
      parsed.data.data,
    );
    if (!match) {
      return NextResponse.json(
        { error: "Only PNG, JPEG and WebP images are accepted." },
        { status: 422 },
      );
    }

    const mime = match[1];
    if (!ALLOWED.includes(mime)) {
      return NextResponse.json(
        { error: "Only PNG, JPEG and WebP images are accepted." },
        { status: 422 },
      );
    }

    const buffer = Buffer.from(match[2], "base64");
    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "The image must be smaller than 2 MB." },
        { status: 413 },
      );
    }

    const extension = mime.split("/")[1];
    const path = `avatars/${auth.session.userId}/avatar.${extension}`;

    let url: string;
    if (isStorageConfigured()) {
      await uploadStorageFile(path, buffer, mime, {
        category: "avatar",
        uploadedBy: auth.session.userId,
      });
      const { getBucket } = await import("@/lib/firebase-storage");
      const [signed] = await getBucket()
        .file(path)
        .getSignedUrl({
          action: "read",
          expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
        });
      url = signed;
    } else {
      url = `data:${mime};base64,${buffer.toString("base64")}`;
    }

    await db
      .update(user)
      .set({ image: url, updatedAt: new Date() })
      .where(eq(user.id, auth.session.userId));

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "profile.avatar_update",
      entity: "user",
      entityId: auth.session.userId,
      metadata: { storage: isStorageConfigured() ? "firebase" : "inline" },
    });

    return NextResponse.json({ data: { url } });
  } catch (error) {
    return serverError(error);
  }
}
