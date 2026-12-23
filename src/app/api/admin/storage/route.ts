import { NextResponse } from "next/server";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiCatalog, storageObjects } from "@/lib/schema";
import { requireModuleApi, serverError } from "@/lib/api";
import {
  deleteStorageFile,
  isStorageConfigured,
  listStorageFiles,
  uploadStorageFile,
} from "@/lib/firebase-storage";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireModuleApi("storage");
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const prefix = url.searchParams.get("prefix") ?? "";

  if (!isStorageConfigured()) {
    const tracked = await db
      .select()
      .from(storageObjects)
      .orderBy(desc(storageObjects.createdAt))
      .limit(100);
    return NextResponse.json({
      data: tracked,
      configured: false,
      message:
        "Firebase Storage is not configured. Set FIREBASE_STORAGE_BUCKET and FIREBASE_SERVICE_ACCOUNT_KEY to enable file browsing.",
    });
  }

  try {
    const result = await listStorageFiles(prefix);
    return NextResponse.json({ data: result.files, configured: true, totalSize: result.totalSize, count: result.count });
  } catch (error) {
    return serverError(error);
  }
}

const uploadSchema = z.object({
  path: z.string().min(3).max(400),
  fileName: z.string().min(1).max(200),
  contentType: z.string().min(3).default("application/octet-stream"),
  contentBase64: z.string().min(1),
});

export async function POST(request: Request) {
  const auth = await requireModuleApi("storage");
  if (auth.response) return auth.response;

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Firebase Storage is not configured on this deployment." },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const content = Buffer.from(parsed.data.contentBase64, "base64");
    if (content.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Files must be 10 MB or smaller." },
        { status: 413 },
      );
    }

    const result = await uploadStorageFile(
      parsed.data.path,
      content,
      parsed.data.contentType,
      { originalName: parsed.data.fileName },
    );

    await db
      .insert(storageObjects)
      .values({
        id: crypto.randomUUID(),
        bucket: process.env.FIREBASE_STORAGE_BUCKET ?? "default",
        path: result.path,
        name: parsed.data.fileName,
        sizeBytes: result.size,
        contentType: parsed.data.contentType,
        category: parsed.data.path.split("/")[0] ?? "other",
        uploadedBy: auth.session.userId,
      })
      .onConflictDoUpdate({
        target: [storageObjects.bucket, storageObjects.path],
        set: {
          sizeBytes: result.size,
          name: parsed.data.fileName,
          contentType: parsed.data.contentType,
          uploadedBy: auth.session.userId,
        },
      });

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "storage.upload",
      entity: "storage_objects",
      entityId: result.path,
      severity: "warning",
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

const deleteSchema = z.object({
  paths: z.array(z.string().min(1)).min(1),
});

export async function DELETE(request: Request) {
  const auth = await requireModuleApi("storage");
  if (auth.response) return auth.response;

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Firebase Storage is not configured on this deployment." },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide at least one file path." },
        { status: 422 },
      );
    }

    const deleted: string[] = [];
    const failed: { path: string; error: string }[] = [];

    for (const path of parsed.data.paths) {
      try {
        await deleteStorageFile(path);
        deleted.push(path);
      } catch (error) {
        failed.push({
          path,
          error: error instanceof Error ? error.message : "Delete failed",
        });
      }
    }

    if (deleted.length > 0) {
      await db
        .delete(storageObjects)
        .where(inArray(storageObjects.path, deleted));
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "storage.delete",
      entity: "storage_objects",
      metadata: { deleted, failed: failed.length },
      severity: "critical",
    });

    return NextResponse.json({ data: { deleted, failed } });
  } catch (error) {
    return serverError(error);
  }
}

