CREATE TABLE "admin_ip_allowlist" (
	"id" text PRIMARY KEY NOT NULL,
	"ip" text NOT NULL,
	"label" text,
	"scope" text DEFAULT 'all' NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"last_seen_at" timestamp,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_modules" (
	"key" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"description" text,
	"group" text DEFAULT 'general' NOT NULL,
	"owner_only" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_role_modules" (
	"id" text PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"module_key" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_user_modules" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"module_key" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"icon" text,
	"accent" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "api_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "api_observed_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"api_id" text NOT NULL,
	"status_code" integer NOT NULL,
	"content_type" text,
	"content_kind" text DEFAULT 'json' NOT NULL,
	"response_schema" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sample" jsonb,
	"field_count" integer DEFAULT 0 NOT NULL,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"source" text DEFAULT 'live' NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"captured_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_pricing" (
	"id" text PRIMARY KEY NOT NULL,
	"api_id" text NOT NULL,
	"price_paise" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"duration_days" integer DEFAULT 30 NOT NULL,
	"request_quota" integer DEFAULT 10000 NOT NULL,
	"daily_limit" integer DEFAULT 1000 NOT NULL,
	"monthly_limit" integer DEFAULT 10000 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_api_limits" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"api_id" text NOT NULL,
	"daily_limit" integer,
	"monthly_limit" integer,
	"request_quota" integer,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "security_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"user_id" text,
	"email" text,
	"ip_address" text,
	"user_agent" text,
	"severity" text DEFAULT 'info' NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet_balances" (
	"user_id" text PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"lifetime_deposited" integer DEFAULT 0 NOT NULL,
	"lifetime_spent" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet_deposits" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"method" text DEFAULT 'upi' NOT NULL,
	"utr" text NOT NULL,
	"reference_id" text,
	"screenshot_path" text,
	"payer_name" text,
	"note" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_note" text,
	"reviewed_by" text,
	"reviewed_at" timestamp,
	"credited_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallet_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text DEFAULT 'deposit' NOT NULL,
	"amount" integer NOT NULL,
	"balance_after" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"reference_type" text,
	"reference_id" text,
	"description" text NOT NULL,
	"actor_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_ip_allowlist" ADD CONSTRAINT "admin_ip_allowlist_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_role_modules" ADD CONSTRAINT "admin_role_modules_module_key_admin_modules_key_fk" FOREIGN KEY ("module_key") REFERENCES "public"."admin_modules"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_user_modules" ADD CONSTRAINT "admin_user_modules_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_user_modules" ADD CONSTRAINT "admin_user_modules_module_key_admin_modules_key_fk" FOREIGN KEY ("module_key") REFERENCES "public"."admin_modules"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_observed_responses" ADD CONSTRAINT "api_observed_responses_api_id_api_catalog_id_fk" FOREIGN KEY ("api_id") REFERENCES "public"."api_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_pricing" ADD CONSTRAINT "api_pricing_api_id_api_catalog_id_fk" FOREIGN KEY ("api_id") REFERENCES "public"."api_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_api_limits" ADD CONSTRAINT "customer_api_limits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_api_limits" ADD CONSTRAINT "customer_api_limits_api_id_api_catalog_id_fk" FOREIGN KEY ("api_id") REFERENCES "public"."api_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "security_events" ADD CONSTRAINT "security_events_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_balances" ADD CONSTRAINT "wallet_balances_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_deposits" ADD CONSTRAINT "wallet_deposits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_deposits" ADD CONSTRAINT "wallet_deposits_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_ip_allowlist_scope_idx" ON "admin_ip_allowlist" USING btree ("scope");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_role_modules_idx" ON "admin_role_modules" USING btree ("role","module_key");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_user_modules_idx" ON "admin_user_modules" USING btree ("user_id","module_key");--> statement-breakpoint
CREATE INDEX "api_categories_status_idx" ON "api_categories" USING btree ("status");--> statement-breakpoint
CREATE INDEX "api_observed_api_idx" ON "api_observed_responses" USING btree ("api_id");--> statement-breakpoint
CREATE INDEX "api_observed_captured_idx" ON "api_observed_responses" USING btree ("captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "api_pricing_api_idx" ON "api_pricing" USING btree ("api_id");--> statement-breakpoint
CREATE INDEX "api_pricing_status_idx" ON "api_pricing" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_api_limits_idx" ON "customer_api_limits" USING btree ("user_id","api_id");--> statement-breakpoint
CREATE INDEX "customer_api_limits_user_idx" ON "customer_api_limits" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "security_events_type_idx" ON "security_events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "security_events_created_idx" ON "security_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wallet_deposits_utr_idx" ON "wallet_deposits" USING btree ("utr");--> statement-breakpoint
CREATE INDEX "wallet_deposits_user_idx" ON "wallet_deposits" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wallet_deposits_status_idx" ON "wallet_deposits" USING btree ("status");--> statement-breakpoint
CREATE INDEX "wallet_tx_user_idx" ON "wallet_transactions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wallet_tx_created_idx" ON "wallet_transactions" USING btree ("created_at");