import { NextResponse } from "next/server";
import { getFirebaseApp } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const app = getFirebaseApp();
    return NextResponse.json({
      ok: true,
      projectId: app.options.projectId ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
