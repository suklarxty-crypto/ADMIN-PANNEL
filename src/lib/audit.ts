import { db } from "./db";
import { auditLogs } from "./schema";
import crypto from "node:crypto";

export type AuditSeverity = "info" | "warning" | "critical";

export async function writeAudit(entry: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  severity?: AuditSeverity;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
}) {
  try {
    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorId: entry.actorId ?? null,
      actorEmail: entry.actorEmail ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      severity: entry.severity ?? "info",
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
      metadata: entry.metadata ?? null,
    });
  } catch (error) {
    console.error("[audit] failed to write audit log", error);
  }
}
