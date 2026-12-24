import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  admin,
  captcha,
  createAccessControl,
  emailOTP,
  twoFactor,
} from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { db } from "./db";
import * as schema from "./schema";
import { checkIpAllowlist, clientIp, recordSecurityEvent } from "./security";
import { checkRateLimit } from "./rate-limit";
import { sendEmail } from "./mail";
import {
  CAPTCHA_PROTECTED_ENDPOINTS,
  isCaptchaProtectedPath,
  turnstileServerConfig,
} from "./turnstile";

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

const captchaConfig = turnstileServerConfig();
const OTP_SEND_PATHS = new Set([
  "/email-otp/send-verification-otp",
  "/email-otp/request-password-reset",
  "/two-factor/send-otp",
]);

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
    // Every customer must confirm ownership of their email with a one-time
    // code before a password sign-in is accepted.
    requireEmailVerification: true,
  },
  emailVerification: {
    // An unverified sign-in attempt triggers a fresh email OTP via the
    // emailOTP plugin override below.
    sendOnSignIn: true,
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
      const body = (context.body ?? {}) as {
        email?: string;
        password?: string;
        newPassword?: string;
        type?: string;
      };
      const ip = clientIp(headers ?? new Headers()) ?? "unknown";

      if (
        path &&
        isCaptchaProtectedPath(path) &&
        turnstileServerConfig().mode === "missing"
      ) {
        return {
          error: {
            status: 503,
            message:
              "Captcha is not configured on this deployment. Set TURNSTILE_SECRET_KEY and NEXT_PUBLIC_TURNSTILE_SITE_KEY.",
          },
        };
      }

      // Passwordless email sign-in would bypass the password step; only the
      // email verification and password reset OTP endpoints are supported.
      if (path === "/sign-in/email-otp" || path === "/forget-password/email-otp") {
        return {
          error: {
            status: 403,
            message:
              "This sign-in method is disabled. Sign in with your password and email verification code.",
          },
        };
      }

      if (path === "/two-factor/disable") {
        return {
          error: {
            status: 403,
            message:
              "Two-factor authentication is mandatory and cannot be disabled. Contact the platform owner if you are locked out.",
          },
        };
      }

      if (path === "/email-otp/send-verification-otp") {
        if (body.type !== "email-verification") {
          return {
            error: {
              status: 400,
              message: "Unsupported verification code type.",
            },
          };
        }
      }

      if (path && OTP_SEND_PATHS.has(path)) {
        const email = (body.email ?? "").trim().toLowerCase();
        const perIp = await checkRateLimit("auth:otp:send:ip", ip, 10, "minute");
        const perEmail = email
          ? await checkRateLimit("auth:otp:send:email", email, 5, "minute")
          : { allowed: true };
        if (!perIp.allowed || !perEmail.allowed) {
          return {
            error: {
              status: 429,
              message:
                "Too many verification code requests. Please wait a minute and try again.",
            },
          };
        }
      }

      if (path === "/sign-up/email") {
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

      if (path === "/email-otp/reset-password" || path === "/reset-password") {
        const password = body.password ?? body.newPassword;
        if (password) {
          const weakness = validatePasswordStrength(password);
          if (weakness) {
            return {
              error: { status: 422, message: weakness },
            };
          }
        }
        return;
      }

      if (path === "/sign-in/email" || path === "/sign-in/username") {
        const identifier = (body.email ?? "").trim().toLowerCase();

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

        // Upgrade legacy customer/staff rows so the mandatory email OTP second
        // factor applies on this sign-in. The owner is excluded here: the
        // session hook remains the hard gate for mandatory owner TOTP.
        if (identifier.includes("@")) {
          const account = await db.query.user.findFirst({
            where: eq(schema.user.email, identifier),
            columns: { id: true, role: true, twoFactorEnabled: true },
          });
          if (
            account &&
            account.role !== "super_admin" &&
            !account.twoFactorEnabled
          ) {
            await db
              .update(schema.user)
              .set({ twoFactorEnabled: true, updatedAt: new Date() })
              .where(eq(schema.user.id, account.id));
          }
        }

        return;
      }
    },
    after: async (context) => {
      const hookPath = (context as { path?: string }).path;
      if (hookPath !== "/sign-in/email") return {};
      const headers = context.request?.headers;
      const ip = clientIp(headers ?? new Headers());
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
          return { data: { ...user, email, twoFactorEnabled: true } };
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
          const ip = clientIp(headers ?? new Headers());

          const adminRow = await db.query.adminRoles.findFirst({
            where: eq(schema.adminRoles.userId, session.userId),
          });
          if (!adminRow) return;

          const decision = await checkIpAllowlist(
            ip,
            adminRow.role === "super_admin" ? "owner" : "all",
          );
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
            throw new APIError(403, {
              message: decision.reason ?? "Sign-in from this IP is not allowed.",
              code: "IP_NOT_ALLOWED",
            });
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
          // There is no bypass: the owner must always confirm with a second
          // factor, otherwise the session is refused.
          if (adminRow.role === "super_admin") {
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
              throw new APIError(403, {
                message:
                  "Two-factor authentication must be enabled for the owner account.",
                code: "OWNER_2FA_REQUIRED",
              });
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
    ...(captchaConfig.mode === "missing"
      ? []
      : [
          captcha({
            provider: "cloudflare-turnstile",
            secretKey: captchaConfig.secretKey,
            endpoints: [...CAPTCHA_PROTECTED_ENDPOINTS],
          }),
        ]),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      storeOTP: "encrypted",
      overrideDefaultEmailVerification: true,
      disableSignUp: true,
      rateLimit: { window: 60, max: 5 },
      async sendVerificationOTP({ email, otp, type }) {
        const purpose =
          type === "forget-password"
            ? "reset your password"
            : "verify your email address";
        await sendEmail({
          to: email,
          subject:
            type === "forget-password"
              ? "Reset your password — ANSH AFT API PANNEL"
              : "Verify your email — ANSH AFT API PANNEL",
          template:
            type === "forget-password"
              ? "password-reset-otp"
              : "email-verification",
          html: `<p>Your one-time code to ${purpose} is:</p><p style="font-size:22px;font-weight:700;letter-spacing:4px">${otp}</p><p>This code expires in 5 minutes. If you did not request it, ignore this email.</p>`,
          text: `Your one-time code to ${purpose} is ${otp}. It expires in 5 minutes. If you did not request it, ignore this email.`,
        });
      },
    }),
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
      otpOptions: {
        period: 5,
        digits: 6,
        allowedAttempts: 5,
        storeOTP: "encrypted",
        async sendOTP({ user, otp }) {
          await sendEmail({
            to: user.email,
            subject: "Your sign-in code — ANSH AFT API PANNEL",
            template: "login-otp",
            html: `<p>Your sign-in verification code is:</p><p style="font-size:22px;font-weight:700;letter-spacing:4px">${otp}</p><p>This code expires in 5 minutes. If you did not try to sign in, change your password immediately.</p>`,
            text: `Your sign-in verification code is ${otp}. It expires in 5 minutes. If you did not try to sign in, change your password immediately.`,
          });
        },
      },
    }),
    nextCookies(),
  ],
});

export { auth, checkIpAllowlist };

export type Session = typeof auth.$Infer.Session;
