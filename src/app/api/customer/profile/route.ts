import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { customerPreferences, user } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  const profile = await db.query.user.findFirst({
    where: eq(user.id, auth.session.userId),
    columns: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  const preferences = await db.query.customerPreferences.findFirst({
    where: eq(customerPreferences.userId, auth.session.userId),
  });

  return NextResponse.json({
    data: {
      ...profile,
      preferences: {
        emailNotifications: preferences?.emailNotifications ?? true,
        inAppNotifications: preferences?.inAppNotifications ?? true,
        billingAlerts: preferences?.billingAlerts ?? true,
        productUpdates: preferences?.productUpdates ?? false,
        weeklyDigest: preferences?.weeklyDigest ?? false,
      },
    },
  });
}

const schema = z.object({
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().optional(),
  image: z.string().url().max(500).nullish(),
  preferences: z
    .object({
      emailNotifications: z.boolean().optional(),
      inAppNotifications: z.boolean().optional(),
      billingAlerts: z.boolean().optional(),
      productUpdates: z.boolean().optional(),
      weeklyDigest: z.boolean().optional(),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile update.", issues: parsed.error.issues },
        { status: 422 },
      );
    }

    const { preferences, ...fields } = parsed.data;

    const [updated] = await db
      .update(user)
      .set({
        ...fields,
        updatedAt: new Date(),
      })
      .where(eq(user.id, auth.session.userId))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image,
      });

    if (preferences) {
      await db
        .insert(customerPreferences)
        .values({
          userId: auth.session.userId,
          ...preferences,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: customerPreferences.userId,
          set: { ...preferences, updatedAt: new Date() },
        });
    }

    await writeAudit({
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      action: "profile.update",
      entity: "user",
      entityId: auth.session.userId,
      metadata: { fields: Object.keys(fields), preferences: Boolean(preferences) },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
