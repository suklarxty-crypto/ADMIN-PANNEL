import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/schema";
import { notify } from "@/lib/notifications";
import { writeAudit } from "@/lib/audit";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name.").max(120),
  email: z.string().email("Please enter a valid email address."),
  subject: z.string().min(3, "Please add a subject.").max(200),
  category: z.enum(["general", "sales", "support", "partnership"]).default("general"),
  message: z.string().min(10, "Please write a little more detail.").max(5000),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid submission.",
          issues: parsed.error.issues,
        },
        { status: 422 },
      );
    }

    const [created] = await db
      .insert(contactMessages)
      .values({
        id: crypto.randomUUID(),
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        category: parsed.data.category,
        message: parsed.data.message,
        status: "new",
      })
      .returning();

    await writeAudit({
      action: "contact.submit",
      entity: "contact_messages",
      entityId: created.id,
      severity: "info",
      metadata: { category: parsed.data.category, email: parsed.data.email },
    });

    const supportEmail = await getSetting<string>("public.support_email", "");
    if (supportEmail) {
      await notify({
        userId: null,
        title: "New contact enquiry",
        body: `${parsed.data.subject} — from ${parsed.data.email}`,
        type: "info",
        metadata: { contactMessageId: created.id },
      });
    }

    return NextResponse.json(
      {
        data: { id: created.id, createdAt: created.createdAt },
        message:
          "Thanks — your message has been received. Our team will reply to the email address you provided.",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[public.contact]", error);
    return NextResponse.json(
      { error: "We could not send your message right now. Please try again." },
      { status: 500 },
    );
  }
}
