import crypto from "node:crypto";
import { db } from "./db";
import { emailLogs } from "./schema";

export type EmailTemplate =
  | "registration"
  | "email-verification"
  | "password-reset"
  | "order-confirmation"
  | "payment-confirmation"
  | "subscription-expiry"
  | "quota-warning"
  | "key-rotation"
  | "security-alert";

export type SendEmailInput = {
  to: string;
  subject: string;
  template: EmailTemplate;
  html?: string;
  text?: string;
};

function renderTemplate(template: EmailTemplate, to: string): string {
  const subject: Record<EmailTemplate, string> = {
    registration: "Welcome to ANSH AFT API PANNEL",
    "email-verification": "Verify your email address",
    "password-reset": "Reset your password",
    "order-confirmation": "Your order is confirmed",
    "payment-confirmation": "Payment received",
    "subscription-expiry": "Your subscription is expiring",
    "quota-warning": "API quota warning",
    "key-rotation": "Your API key was rotated",
    "security-alert": "Security alert on your account",
  };
  return subject[template];
}

/**
 * Sends an email through the configured provider.
 * When no provider is configured the message is logged to the email log
 * table and rendered in the server console so local development still works.
 */
export async function sendEmail(input: SendEmailInput): Promise<{ id: string; delivered: boolean }> {
  const id = crypto.randomUUID();
  const subject = input.subject || renderTemplate(input.template, input.to);
  const resendKey = process.env.RESEND_API_KEY;
  const smtpHost = process.env.SMTP_HOST;

  try {
    if (resendKey) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM ?? "ANSH AFT API PANNEL <no-reply@ansh-aft.local>",
          to: [input.to],
          subject,
          html: input.html ?? `<p>${subject}</p>`,
          text: input.text ?? subject,
        }),
      });
      if (!response.ok) {
        throw new Error(`Email provider responded ${response.status}`);
      }
      await db.insert(emailLogs).values({
        id,
        to: input.to,
        subject,
        template: input.template,
        status: "sent",
      });
      return { id, delivered: true };
    }

    await db.insert(emailLogs).values({
      id,
      to: input.to,
      subject,
      template: input.template,
      status: smtpHost ? "queued" : "logged",
      error: smtpHost ? null : "No email provider configured — logged locally.",
    });

    if (process.env.NODE_ENV !== "production") {
      console.info(`[email:preview] ${input.to} — ${subject}`);
    }
    return { id, delivered: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await db.insert(emailLogs).values({
      id,
      to: input.to,
      subject,
      template: input.template,
      status: "failed",
      error: message,
    });
    return { id, delivered: false };
  }
}
