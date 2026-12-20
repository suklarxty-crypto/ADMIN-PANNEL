import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/schema";
import { requireUserApi, serverError } from "@/lib/api";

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
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ data: profile });
}

const schema = z.object({
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().optional(),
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

    const [updated] = await db
      .update(user)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(user.id, auth.session.userId))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
      });

    return NextResponse.json({ data: updated });
  } catch (error) {
    return serverError(error);
  }
}
