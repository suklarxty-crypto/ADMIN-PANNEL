import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { db } from "./db";
import { emailLogs } from "./schema";

export type EmailTemplate =
  | "registration"
  | "email-verification"
  | "login-otp"
  | "password-reset"
  | "password-reset-otp"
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

export type EmailDeliveryProvider = "resend" | "smtp" | "none";

export function emailDeliveryProvider(): EmailDeliveryProvider {
  if ((process.env.RESEND_API_KEY ?? "").trim()) return "resend";
  if ((process.env.SMTP_HOST ?? "").trim()) return "smtp";
  return "none";
}

function renderTemplate(template: EmailTemplate): string {
  const subject: Record<EmailTemplate, string> = {
    registration: "Welcome to ANSH AFT API PANNEL",
    "email-verification": "Verify your email address",
    "login-otp": "Your sign-in verification code",
    "password-reset": "Reset your password",
    "password-reset-otp": "Your password reset code",
    "order-confirmation": "Your order is confirmed",
    "payment-confirmation": "Payment received",
    "subscription-expiry": "Your subscription is expiring",
    "quota-warning": "API quota warning",
    "key-rotation": "Your API key was rotated",
    "security-alert": "Security alert on your account",
  };
  return subject[template];
}

async function sendViaResend(
  apiKey: string,
  from: string,
  input: SendEmailInput,
  subject: string,
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject,
      html: input.html ?? `<p>${subject}</p>`,
      text: input.text ?? subject,
    }),
  });
  if (!response.ok) {
    throw new Error(`Email provider responded ${response.status}`);
  }
}

async function sendViaSmtp(
  host: string,
  from: string,
  input: SendEmailInput,
  subject: string,
): Promise<void> {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === "true" ||
    process.env.SMTP_SECURE === "1" ||
    port === 465;
  const user = (process.env.SMTP_USER ?? "").trim();
  const pass = process.env.SMTP_PASS ?? "";

  const transport = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  await transport.sendMail({
    from,
    to: input.to,
    subject,
    html: input.html ?? `<p>${subject}</p>`,
    text: input.text ?? subject,
  });
}

/**
 * Sends an email through the configured provider (Resend first, then SMTP).
 * When no provider is configured the message is recorded in the email log
 * table as `logged` and never contains the message body.
 */
export async function sendEmail(
  input: SendEmailInput,
): Promise<{ id: string; delivered: boolean }> {
  const id = crypto.randomUUID();
  const subject = input.subject || renderTemplate(input.template);
  const resendKey = (process.env.RESEND_API_KEY ?? "").trim();
  const smtpHost = (process.env.SMTP_HOST ?? "").trim();
  const from =
    process.env.MAIL_FROM ?? "ANSH AFT API PANNEL <no-reply@ansh-aft.local>";

  try {
    if (resendKey) {
      await sendViaResend(resendKey, from, input, subject);
      await db.insert(emailLogs).values({
        id,
        to: input.to,
        subject,
        template: input.template,
        status: "sent",
      });
      return { id, delivered: true };
    }

    if (smtpHost) {
      await sendViaSmtp(smtpHost, from, input, subject);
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
      status: "logged",
      error: "No email provider configured — logged locally.",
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
