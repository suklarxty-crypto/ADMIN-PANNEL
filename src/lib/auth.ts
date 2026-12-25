import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "@/lib/db";
import * as authSchema from "@/lib/schema/auth-schema";

const isProduction = process.env.NODE_ENV === "production";
const explicitBaseURL = process.env.BETTER_AUTH_URL;

const baseURL =
  isProduction && explicitBaseURL
    ? explicitBaseURL
    : {
        allowedHosts: ["*", "localhost:*", "127.0.0.1:*"],
        fallback: explicitBaseURL,
      };

const crossSiteCookies = !isProduction || !explicitBaseURL;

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
    ...(crossSiteCookies
      ? {
          defaultCookieAttributes: {
            sameSite: "none" as const,
            secure: true,
            partitioned: true,
          },
        }
      : {}),
  },
});
