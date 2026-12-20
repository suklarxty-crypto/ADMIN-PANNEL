CREATE TABLE "customer_api_access" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"api_id" text NOT NULL,
	"order_id" text,
	"granted_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "api_id" text;--> statement-breakpoint
ALTER TABLE "customer_api_access" ADD CONSTRAINT "customer_api_access_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_api_access" ADD CONSTRAINT "customer_api_access_api_id_api_catalog_id_fk" FOREIGN KEY ("api_id") REFERENCES "public"."api_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_api_access" ADD CONSTRAINT "customer_api_access_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_api_access_idx" ON "customer_api_access" USING btree ("user_id","api_id");--> statement-breakpoint
CREATE INDEX "customer_api_access_api_idx" ON "customer_api_access" USING btree ("api_id");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_api_id_api_catalog_id_fk" FOREIGN KEY ("api_id") REFERENCES "public"."api_catalog"("id") ON DELETE set null ON UPDATE no action;