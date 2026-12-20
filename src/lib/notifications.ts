import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { notifications } from "@/lib/schema";

export async function notify(input: {
  userId: string | null;
  title: string;
  body: string;
  type?: "info" | "success" | "warning" | "error";
  channel?: string;
  metadata?: Record<string, unknown> | null;
}) {
  try {
    await db.insert(notifications).values({
      id: crypto.randomUUID(),
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type ?? "info",
      channel: input.channel ?? "in_app",
      metadata: input.metadata ?? null,
    });
  } catch (error) {
    console.error("[notify] failed to store notification", error);
  }
}
