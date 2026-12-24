ALTER TABLE "user" ALTER COLUMN "two_factor_enabled" SET DEFAULT true;--> statement-breakpoint
UPDATE "user" SET "two_factor_enabled" = true WHERE "role" <> 'super_admin' AND "two_factor_enabled" = false;
