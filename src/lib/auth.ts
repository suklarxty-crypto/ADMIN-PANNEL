import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, createAccessControl, twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import * as schema from "./schema";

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

export const auth = betterAuth({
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
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    defaultCookieAttributes:
      process.env.NODE_ENV === "production"
        ? undefined
        : { sameSite: "none", secure: true },
  },
  plugins: [
    admin({
      defaultRole: "customer",
      adminRoles: ["admin", "super_admin"],
      roles,
    }),
    twoFactor({
      issuer: "ANSH AFT API PANNEL",
      skipVerificationOnEnable: false,
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
