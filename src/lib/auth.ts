import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@/lib/db";
import * as authSchema from "@/lib/schema/auth-schema";

const isProduction = process.env.NODE_ENV === "production";

const baseURL = isProduction
  ? process.env.BETTER_AUTH_URL
  : {
      allowedHosts: ["*", "localhost:*", "127.0.0.1:*"],
      fallback: process.env.BETTER_AUTH_URL,
    };

export const auth = betterAuth({
  baseURL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  advanced: {
    trustedProxyHeaders: true,
    ...(isProduction
      ? {}
      : {
          defaultCookieAttributes: {
            sameSite: "none" as const,
            secure: true,
            partitioned: true,
          },
        }),
  },
});
