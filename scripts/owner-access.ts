import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import {
  generateRandomString,
  hashPassword,
  symmetricDecrypt,
  symmetricEncrypt,
} from "better-auth/crypto";
import { db } from "../src/lib/db";
import {
  account,
  adminRoles,
  securityEvents,
  session,
  twoFactor,
  user,
} from "../src/lib/schema";
import { validatePasswordStrength } from "../src/lib/auth";

const ISSUER = "ANSH AFT API PANNEL";

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const inline = process.argv.find((value) => value.startsWith(`--${name}=`));
  return inline?.split("=").slice(1).join("=");
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function secretKey(): string {
  const value = process.env.BETTER_AUTH_SECRET;
  if (!value) {
    throw new Error("BETTER_AUTH_SECRET is not configured.");
  }
  return value;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 2)}***@${domain}`;
}

async function resolveAdmin(email: string) {
  const row = await db
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      banned: user.banned,
      role: adminRoles.role,
    })
    .from(user)
    .innerJoin(adminRoles, eq(adminRoles.userId, user.id))
    .where(eq(user.email, email.trim().toLowerCase()));

  const admin = row[0];
  if (!admin) {
    throw new Error(
      `No administrator account found for ${email}. Create one with "npm run admin:create".`,
    );
  }
  return admin;
}

async function resolveTargetAdmin(): Promise<Awaited<ReturnType<typeof resolveAdmin>>> {
  const requested = option("email");
  if (requested) return resolveAdmin(requested);

  const owners = await db
    .select({
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      banned: user.banned,
      role: adminRoles.role,
    })
    .from(user)
    .innerJoin(adminRoles, eq(adminRoles.userId, user.id))
    .where(eq(adminRoles.role, "super_admin"));

  if (owners.length === 0) {
    throw new Error("No owner (super_admin) account found.");
  }
  if (owners.length > 1) {
    const list = owners.map((owner) => owner.email).join(", ");
    throw new Error(
      `Multiple owner accounts exist (${list}). Pass --email <address> to choose one.`,
    );
  }
  return owners[0];
}

function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    process.stdin.on("data", (chunk: Buffer | string) =>
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk),
    );
    process.stdin.on("end", () =>
      resolve(Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "")),
    );
    process.stdin.on("error", reject);
  });
}

function promptHidden(prompt: string): Promise<string> {
  if (!process.stdin.isTTY) return readStdin();

  process.stdout.write(prompt);
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    let value = "";

    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (char === "\u001b" || char === "\t") continue;
        value += char;
        process.stdout.write("*");
      }
    };

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
  });
}

async function decryptStoredSecret(encrypted: string): Promise<string | Uint8Array> {
  const decoded = await symmetricDecrypt({ key: secretKey(), data: encrypted });
  if (decoded.startsWith("base32:")) {
    return base32.decode(decoded.slice(7).toUpperCase());
  }
  return decoded;
}

async function verifyOwner() {
  const admin = await resolveTargetAdmin();
  const credential = await db.query.account.findFirst({
    where: (table, { and, eq: equals }) =>
      and(eq(table.userId, admin.id), equals(table.providerId, "credential")),
  });
  const totp = await db.query.twoFactor.findFirst({
    where: (table, { eq: equals }) => equals(table.userId, admin.id),
  });
  const sessions = await db.select({ id: session.id }).from(session).where(eq(session.userId, admin.id));

  console.log(`Owner verified: yes`);
  console.log(`Email: ${admin.email}`);
  console.log(`Role: ${admin.role}`);
  console.log(`Email verified: ${admin.emailVerified ? "yes" : "no"}`);
  console.log(`Account active: ${admin.banned ? "no (banned)" : "yes"}`);
  console.log(`Password credential: ${credential?.password ? "configured" : "missing"}`);
  console.log(`Mandatory 2FA: ${admin.twoFactorEnabled ? "enabled" : "disabled"}`);
  console.log(`TOTP enrolled: ${totp ? (totp.verified ? "yes" : "pending") : "no"}`);
  console.log(`Backup codes stored: ${totp?.backupCodes ? "yes" : "no"}`);
  console.log(`Active sessions: ${sessions.length}`);

  if (admin.role !== "super_admin") {
    console.log("Note: this account is not the owner (super_admin).");
  }
  if (!admin.emailVerified) {
    console.log("Action needed: owner email is not verified.");
  }
  if (!admin.twoFactorEnabled || !totp) {
    console.log("Action needed: mandatory 2FA is not fully enrolled. Run 2fa-reset.");
  }
}

async function resetPassword() {
  const admin = await resolveTargetAdmin();
  if (admin.role !== "super_admin" && !hasFlag("allow-non-owner")) {
    throw new Error(
      "Refusing to reset a non-owner account without --allow-non-owner.",
    );
  }

  const fromStdin = hasFlag("password-stdin") || !process.stdin.isTTY;
  let password: string;

  if (fromStdin) {
    password = await readStdin();
    if (!password) throw new Error("No password provided on stdin.");
  } else {
    password = await promptHidden(`New password for ${admin.email}: `);
    if (!password) throw new Error("No password provided.");
    const confirmation = await promptHidden("Confirm new password: ");
    if (password !== confirmation) throw new Error("Passwords do not match.");
  }

  const weakness = validatePasswordStrength(password);
  if (weakness) throw new Error(weakness);

  const credential = await db.query.account.findFirst({
    where: (table, { and, eq: equals }) =>
      and(eq(table.userId, admin.id), equals(table.providerId, "credential")),
  });
  if (!credential) {
    throw new Error("This administrator has no password credential to update.");
  }

  const passwordHash = await hashPassword(password);
  await db
    .update(account)
    .set({ password: passwordHash, updatedAt: new Date() })
    .where(eq(account.id, credential.id));
  await db
    .update(user)
    .set({ updatedAt: new Date() })
    .where(eq(user.id, admin.id));

  const removed = await db
    .delete(session)
    .where(eq(session.userId, admin.id))
    .returning({ id: session.id });

  await db.insert(securityEvents).values({
    id: crypto.randomUUID(),
    type: "auth.owner_password_reset",
    userId: admin.id,
    email: admin.email,
    severity: "warning",
    metadata: { via: "owner-access-cli", sessionsRevoked: removed.length },
  });

  console.log(`Password updated for ${maskEmail(admin.email)}.`);
  console.log(`Existing sessions revoked: ${removed.length}`);
  console.log(
    `Mandatory 2FA left ${admin.twoFactorEnabled ? "enabled" : "disabled — run 2fa-reset before signing in"}.`,
  );
}

async function twoFactorStatus() {
  const admin = await resolveTargetAdmin();
  const totp = await db.query.twoFactor.findFirst({
    where: (table, { eq: equals }) => equals(table.userId, admin.id),
  });

  console.log(`Email: ${admin.email}`);
  console.log(`Role: ${admin.role}`);
  console.log(`Mandatory 2FA: ${admin.twoFactorEnabled ? "enabled" : "disabled"}`);
  console.log(`TOTP record: ${totp ? "present" : "missing"}`);
  if (totp) {
    console.log(`TOTP verified: ${totp.verified ? "yes" : "no"}`);
    console.log(`Failed verification count: ${totp.failedVerificationCount}`);
    console.log(`Locked until: ${totp.lockedUntil ? totp.lockedUntil.toISOString() : "not locked"}`);
    console.log(`Backup codes stored: ${totp.backupCodes ? "yes" : "no"}`);
  }
}

async function twoFactorCode() {
  const admin = await resolveTargetAdmin();
  const totp = await db.query.twoFactor.findFirst({
    where: (table, { eq: equals }) => equals(table.userId, admin.id),
  });
  if (!totp) {
    throw new Error("TOTP is not configured for this account. Run 2fa-reset.");
  }
  if (totp.lockedUntil && totp.lockedUntil.getTime() > Date.now()) {
    throw new Error(
      `Two-factor verification is temporarily locked until ${totp.lockedUntil.toISOString()}.`,
    );
  }
  const secret = await decryptStoredSecret(totp.secret);
  const code = await createOTP(secret, { digits: 6, period: 30 }).totp();
  const remaining = 30 - (Math.floor(Date.now() / 1000) % 30);
  console.log(`Current 6-digit code for ${admin.email}: ${code}`);
  console.log(`Valid for about ${remaining} seconds. Do not share this code.`);
}

async function twoFactorReset() {
  if (!hasFlag("confirm")) {
    throw new Error(
      "This replaces the owner's TOTP secret and invalidates existing authenticator entries. Re-run with --confirm to proceed.",
    );
  }
  const admin = await resolveTargetAdmin();
  if (admin.role !== "super_admin" && !hasFlag("allow-non-owner")) {
    throw new Error(
      "Refusing to reset 2FA for a non-owner account without --allow-non-owner.",
    );
  }

  const secret = generateRandomString(32);
  const encryptedSecret = await symmetricEncrypt({
    key: secretKey(),
    data: secret,
  });
  const backupCodesPlain = Array.from({ length: 10 }, () => {
    const raw = generateRandomString(10);
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
  const encryptedBackupCodes = await symmetricEncrypt({
    key: secretKey(),
    data: JSON.stringify(backupCodesPlain),
  });

  const existing = await db.query.twoFactor.findFirst({
    where: (table, { eq: equals }) => equals(table.userId, admin.id),
  });
  if (existing) {
    await db
      .update(twoFactor)
      .set({
        secret: encryptedSecret,
        backupCodes: encryptedBackupCodes,
        verified: true,
        failedVerificationCount: 0,
        lockedUntil: null,
      })
      .where(eq(twoFactor.id, existing.id));
  } else {
    await db.insert(twoFactor).values({
      id: crypto.randomUUID(),
      userId: admin.id,
      secret: encryptedSecret,
      backupCodes: encryptedBackupCodes,
      verified: true,
      failedVerificationCount: 0,
      lockedUntil: null,
    });
  }

  await db
    .update(user)
    .set({ twoFactorEnabled: true, updatedAt: new Date() })
    .where(eq(user.id, admin.id));

  const removed = await db
    .delete(session)
    .where(eq(session.userId, admin.id))
    .returning({ id: session.id });

  await db.insert(securityEvents).values({
    id: crypto.randomUUID(),
    type: "auth.owner_2fa_reset",
    userId: admin.id,
    email: admin.email,
    severity: "critical",
    metadata: { via: "owner-access-cli", sessionsRevoked: removed.length },
  });

  const totpUri = createOTP(secret, { digits: 6, period: 30 }).url(
    ISSUER,
    admin.email,
  );

  console.log(`2FA reconfigured for ${admin.email}. Mandatory 2FA remains enabled.`);
  console.log(`Existing sessions revoked: ${removed.length}`);
  console.log("");
  console.log("Add this account to your authenticator app now:");
  console.log(totpUri);
  console.log("");
  console.log("Save these one-time backup codes safely (each works once):");
  for (const code of backupCodesPlain) console.log(`  ${code}`);
  console.log("");
  console.log("Do not paste this output into logs or chat. To get a login code later, run:");
  console.log(`  npx tsx scripts/owner-access.ts 2fa-code --email ${admin.email}`);
}

async function main() {
  const command = process.argv[2];
  switch (command) {
    case "verify":
      await verifyOwner();
      break;
    case "reset-password":
      await resetPassword();
      break;
    case "2fa-status":
      await twoFactorStatus();
      break;
    case "2fa-code":
      await twoFactorCode();
      break;
    case "2fa-reset":
      await twoFactorReset();
      break;
    default:
      console.log(`Usage: npm run owner:verify | owner:reset-password | owner:2fa-status | owner:2fa-code | owner:2fa-reset -- --confirm`);
      console.log(`Optional flags: --email <address> --password-stdin --confirm --allow-non-owner`);
      process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Owner access command failed.");
  process.exit(1);
});
