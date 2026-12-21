import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { auth } from "../src/lib/auth";
import { adminRoles, user } from "../src/lib/schema";

/**
 * Provisions the first administrator account.
 *
 * Usage:
 *   npm run admin:create -- --email admin@example.com --name "Admin" --password "…" --role super_admin
 *
 * The password can also be supplied through the ADMIN_PASSWORD environment
 * variable. It is never stored in the repository.
 */

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const inline = process.argv.find((value) => value.startsWith(`--${name}=`));
  return inline?.split("=").slice(1).join("=");
}

async function main() {
  const email = (arg("email") ?? process.env.ADMIN_EMAIL)?.trim().toLowerCase();
  const name = (arg("name") ?? process.env.ADMIN_NAME)?.trim() ?? "Administrator";
  const password = arg("password") ?? process.env.ADMIN_PASSWORD;
  const role = (arg("role") ?? process.env.ADMIN_ROLE ?? "super_admin").trim();

  if (!email || !password) {
    console.error(
      "Usage: npm run admin:create -- --email <email> --password <password> [--name <name>] [--role super_admin]",
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error("The password must be at least 10 characters long.");
    process.exit(1);
  }

  if (!["super_admin", "admin", "support", "viewer"].includes(role)) {
    console.error(
      "Role must be one of: super_admin, admin, support, viewer.",
    );
    process.exit(1);
  }

  const existing = await db.query.user.findFirst({
    where: eq(user.email, email),
  });

  let userId: string;

  if (existing) {
    userId = existing.id;
    console.log(`User ${email} already exists — promoting to ${role}.`);
  } else {
    const origin = process.env.BETTER_AUTH_URL || "http://localhost:4000";
    const result = await auth.api.signUpEmail({
      body: { email, password, name },
      headers: new Headers({
        host: new URL(origin).host,
        origin,
      }),
    });
    userId = result.user.id;
    console.log(`Created account ${email}.`);
  }

  await db
    .update(user)
    .set({ role, emailVerified: true, updatedAt: new Date() })
    .where(eq(user.id, userId));

  await db
    .insert(adminRoles)
    .values({
      id: crypto.randomUUID(),
      userId,
      role,
    })
    .onConflictDoUpdate({
      target: adminRoles.userId,
      set: { role, updatedAt: new Date() },
    });

  console.log(`Administrator ready. Sign in at /admin/login as ${email}.`);
  process.exit(0);
}

main().catch((error) => {
  console.error("Could not create the administrator:", error);
  process.exit(1);
});
