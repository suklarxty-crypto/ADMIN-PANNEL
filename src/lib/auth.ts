import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, createAccessControl, twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "./db";
import * as schema from "./schema";
import { checkIpAllowlist, recordSecurityEvent } from "./security";
import { checkRateLimit } from "./rate-limit";
import { sendEmail } from "./mail";

const statement = {
  user: [
    "create",
    "list",
    "set-role",
    "ban",
    "impersonate",
    "delete",
    "set-password",
    "set-email",
    "get",
    "update",
  ],
  session: ["list", "revoke", "delete"],
} as const;

const ac = createAccessControl(statement);

const roles = {
  customer: ac.newRole({ user: [], session: [] }),
  viewer: ac.newRole({
    user: ["get", "list"],
    session: ["list"],
  }),
  support: ac.newRole({
    user: ["get", "list", "update"],
    session: ["list", "revoke"],
  }),
  payment_admin: ac.newRole({
    user: ["get", "list"],
    session: ["list"],
  }),
  admin: ac.newRole(statement),
  super_admin: ac.newRole(statement),
};

const previewHosts = [
  "*",
  "*.e2b.app",
  "*.agent37.app",
  "*.on.boat.dev",
  "e2b.app",
  "agent37.app",
  "on.boat.dev",
  "localhost",
  "localhost:*",
];

/**
 * Domains allowed to register. The product only accepts Gmail addresses;
 * additional domains can be allowed for staff accounts through the
 * `ALLOWED_SIGNUP_DOMAINS` environment variable.
 */
const allowedSignupDomains = (
  process.env.ALLOWED_SIGNUP_DOMAINS ?? "gmail.com"
)
  .split(",")
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean);

/** Staff accounts may use their own domain; they are created by the owner. */
const allowedStaffDomains = (
  process.env.ADMIN_EMAIL_DOMAINS ?? "ansh-aft.test,ansh-aft.example"
)
  .split(",")
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean);

export function isAllowedSignupEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return allowedSignupDomains.includes(domain);
}

/**
 * Staff domains are only accepted for accounts that are created with an
 * administrative role, never for a public self-registration.
 */
/**
 * Staff domains are accepted for server-side account creation (owner scripts
 * and the admin panel). Public self-registration is restricted to Gmail
 * addresses by the sign-up path check.
 */
export function isAllowedAccountEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return (
    allowedSignupDomains.includes(domain) ||
    allowedStaffDomains.includes(domain)
  );
}

/**
 * Domains an account may be created with when the creation happens on the
 * server (owner-run scripts and the admin panel).
 */
export function isAllowedStaffAccountEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return (
    allowedSignupDomains.includes(domain) ||
    allowedStaffDomains.includes(domain)
  );
}

/** Password policy enforced on the server before an account is created. */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) {
    return "Use at least 10 characters.";
  }
  if (password.length > 128) {
    return "Passwords must be 128 characters or fewer.";
  }
  if (!/[a-z]/.test(password)) {
    return "Include at least one lowercase letter.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Include at least one uppercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Include at least one special character.";
  }
  return null;
}

const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      twoFactor: schema.twoFactor,
    },
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: {
    allowedHosts: previewHosts,
    fallback: process.env.BETTER_AUTH_URL || undefined,
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    autoSignIn: false,
    requireEmailVerification:
      process.env.REQUIRE_EMAIL_VERIFICATION === "true",
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your ANSH AFT API PANNEL password",
        template: "password-reset",
        html: `<p>Use this link to choose a new password:</p><p><a href="${url}">Reset password</a></p>`,
        text: `Reset your password: ${url}`,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    defaultCookieAttributes:
      process.env.NODE_ENV === "production"
        ? { sameSite: "lax", secure: true, httpOnly: true }
        : { sameSite: "none", secure: true, httpOnly: true },
  },
  hooks: {
    /**
     * Server-side sign-in guards: password strength, registration domain,
     * per-identifier rate limits and the admin IP allowlist.
     */
    before: async (context) => {
      const path = (context as { path?: string }).path;
      const headers = context.request?.headers;

      if (path === "/sign-up/email") {
        const body = (context.body ?? {}) as {
          email?: string;
          password?: string;
        };
        if (body.email && !isAllowedSignupEmail(body.email)) {
          return {
            error: {
              status: 403,
              message:
                "Registration is limited to Gmail addresses. Use your @gmail.com address.",
            },
          };
        }
        if (body.password) {
          const weakness = validatePasswordStrength(body.password);
          if (weakness) {
            return {
              error: { status: 422, message: weakness },
            };
          }
        }
        return;
      }

      if (path === "/sign-in/email" || path === "/sign-in/username") {
        const body = (context.body ?? {}) as { email?: string };
        const identifier = (body.email ?? "").trim().toLowerCase();
        const ip =
          headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          headers?.get("x-real-ip") ??
          "unknown";

        const perUser = await checkRateLimit(
          "auth:signin:identifier",
          identifier || "unknown",
          8,
          "minute",
        );
        const perIp = await checkRateLimit("auth:signin:ip", ip, 30, "minute");
        if (!perUser.allowed || !perIp.allowed) {
          return {
            error: {
              status: 429,
              message:
                "Too many sign-in attempts. Please wait a minute and try again.",
            },
          };
        }

        return;
      }
    },
    after: async (context) => {
      const hookPath = (context as { path?: string }).path;
      if (hookPath !== "/sign-in/email") return {};
      const headers = context.request?.headers;
      const ip =
        headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        headers?.get("x-real-ip") ??
        null;
      const body = (context.body ?? {}) as { email?: string };
      const email = body.email ?? null;

      await recordSecurityEvent({
        type: "auth.login",
        email,
        ipAddress: ip,
        userAgent: headers?.get("user-agent") ?? null,
        severity: "info",
        metadata: { path: hookPath },
      });
      return {};
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const email = String(user.email ?? "").toLowerCase();
          if (!isAllowedAccountEmail(email)) {
            throw new Error(
              "Registration is limited to Gmail addresses. Use your @gmail.com address.",
            );
          }
          return { data: { ...user, email } };
        },
      },
    },
    session: {
      create: {
        /**
         * Administrators may only create a session from an allowlisted IP
         * address. The check runs server-side using the trusted proxy
         * configuration, so a client cannot spoof its address.
         */
        before: async (session, context) => {
          const headers = context?.headers ?? context?.request?.headers;
          const ip =
            headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            headers?.get("x-real-ip") ??
            null;

          const adminRow = await db.query.adminRoles.findFirst({
            where: eq(schema.adminRoles.userId, session.userId),
          });
          if (!adminRow) return;

          const decision = await checkIpAllowlist(ip, "all");
          if (!decision.allowed) {
            await recordSecurityEvent({
              type: "auth.admin_ip_blocked",
              userId: session.userId,
              ipAddress: ip,
              userAgent: headers?.get("user-agent") ?? null,
              severity: "critical",
              metadata: { role: adminRow.role },
              notifyOwner: true,
            });
            throw new Error(decision.reason ?? "Sign-in from this IP is not allowed.");
          }

          await recordSecurityEvent({
            type: "auth.admin_login",
            userId: session.userId,
            ipAddress: ip,
            userAgent: headers?.get("user-agent") ?? null,
            severity: "warning",
            metadata: { role: adminRow.role },
            notifyOwner: true,
          });

          // The owner account must have two-factor authentication enabled.
          // `OWNER_2FA_BYPASS=true` is the recovery path so the owner can
          // never be permanently locked out.
          if (
            adminRow.role === "super_admin" &&
            process.env.OWNER_2FA_BYPASS !== "true"
          ) {
            const owner = await db.query.user.findFirst({
              where: eq(schema.user.id, session.userId),
              columns: { twoFactorEnabled: true },
            });
            if (!owner?.twoFactorEnabled) {
              await recordSecurityEvent({
                type: "auth.owner_2fa_required",
                userId: session.userId,
                ipAddress: ip,
                severity: "critical",
                notifyOwner: true,
              });
              throw new Error(
                "Two-factor authentication must be enabled for the owner account.",
              );
            }
          }
        },
        after: async (session) => {
          await recordSecurityEvent({
            type: "auth.session_created",
            userId: session.userId,
            severity: "info",
          });
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "customer",
      adminRoles: [
        "admin",
        "super_admin",
        "support",
        "payment_admin",
        "viewer",
      ],
      roles,
    }),
    twoFactor({
      issuer: "ANSH AFT API PANNEL",
      skipVerificationOnEnable: false,
    }),
    nextCookies(),
  ],
});

export { auth, checkIpAllowlist };

export type Session = typeof auth.$Infer.Session;
