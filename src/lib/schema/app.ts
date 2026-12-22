import {
  pgTable,
  text,
  boolean,
  integer,
  bigint,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Admin roles: super_admin | admin | support | viewer */
export const adminRoles = pgTable(
  "admin_roles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("admin"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_roles_user_idx").on(t.userId)],
);

export const apiProviders = pgTable(
  "api_providers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").notNull().default("http"),
    credentialReference: text("credential_reference"),
    baseUrl: text("base_url").notNull(),
    authMethod: text("auth_method").notNull().default("api_key"),
    status: text("status").notNull().default("active"),
    lastTestedAt: timestamp("last_tested_at"),
    lastSuccessAt: timestamp("last_success_at"),
    lastError: text("last_error"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("api_providers_name_idx").on(t.name)],
);

export const providerCredentials = pgTable(
  "provider_credentials",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => apiProviders.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    encryptedValue: text("encrypted_value").notNull(),
    hint: text("hint"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("provider_credential_key_idx").on(t.providerId, t.key)],
);

export const apiCatalog = pgTable(
  "api_catalog",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull(),
    category: text("category").notNull().default("utility"),
    logo: text("logo"),
    baseUrl: text("base_url").notNull(),
    endpoint: text("endpoint").notNull(),
    httpMethod: text("http_method").notNull().default("GET"),
    authType: text("auth_type").notNull().default("api_key"),
    requiredParams: jsonb("required_params").notNull().default([]),
    optionalParams: jsonb("optional_params").notNull().default([]),
    requiredHeaders: jsonb("required_headers").notNull().default([]),
    features: jsonb("features").notNull().default([]),
    useCases: jsonb("use_cases").notNull().default([]),
    requestExample: text("request_example"),
    responseExample: text("response_example"),
    providerId: text("provider_id").references(() => apiProviders.id, {
      onDelete: "set null",
    }),
    creditCost: integer("credit_cost").notNull().default(1),
    rateLimitPerMinute: integer("rate_limit_per_minute").notNull().default(60),
    monthlyQuota: integer("monthly_quota").notNull().default(10000),
    annualQuota: integer("annual_quota").notNull().default(120000),
    status: text("status").notNull().default("active"),
    visibility: text("visibility").notNull().default("public"),
    maintenanceMode: boolean("maintenance_mode").notNull().default(false),
    maintenanceMessage: text("maintenance_message"),
    documentation: text("documentation"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("api_catalog_category_idx").on(t.category),
    index("api_catalog_status_idx").on(t.status),
  ],
);

export const customerApiKeys = pgTable(
  "customer_api_keys",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    prefix: text("prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    status: text("status").notNull().default("active"),
    rateLimitPerMinute: integer("rate_limit_per_minute").notNull().default(60),
    monthlyQuota: integer("monthly_quota"),
    expiresAt: timestamp("expires_at"),
    lastUsedAt: timestamp("last_used_at"),
    lastUsedIp: text("last_used_ip"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("api_keys_user_idx").on(t.userId),
    index("api_keys_hash_idx").on(t.keyHash),
    index("api_keys_prefix_idx").on(t.prefix),
  ],
);

export const apiKeyApiAccess = pgTable(
  "api_key_api_access",
  {
    id: text("id").primaryKey(),
    apiKeyId: text("api_key_id")
      .notNull()
      .references(() => customerApiKeys.id, { onDelete: "cascade" }),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("api_key_api_access_idx").on(t.apiKeyId, t.apiId),
    index("api_key_api_access_api_idx").on(t.apiId),
  ],
);

export const plans = pgTable(
  "plans",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    tier: text("tier").notNull().default("starter"),
    priceMonthly: bigint("price_monthly", { mode: "number" }).notNull().default(0),
    priceAnnual: bigint("price_annual", { mode: "number" }).notNull().default(0),
    priceCustom: bigint("price_custom", { mode: "number" }),
    durationDays: integer("duration_days"),
    isPopular: boolean("is_popular").notNull().default(false),
    currency: text("currency").notNull().default("USD"),
    credits: integer("credits").notNull().default(0),
    requestQuota: integer("request_quota").notNull().default(0),
    discountPercent: integer("discount_percent").notNull().default(0),
    features: jsonb("features").notNull().default([]),
    status: text("status").notNull().default("active"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("plans_status_idx").on(t.status)],
);

export const planApiAccess = pgTable(
  "plan_api_access",
  {
    id: text("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("plan_api_access_idx").on(t.planId, t.apiId),
    index("plan_api_access_api_idx").on(t.apiId),
  ],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("active"),
    billingInterval: text("billing_interval").notNull().default("monthly"),
    currentPeriodStart: timestamp("current_period_start").notNull().defaultNow(),
    currentPeriodEnd: timestamp("current_period_end").notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    cancelledAt: timestamp("cancelled_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("subscriptions_user_idx").on(t.userId),
    index("subscriptions_status_idx").on(t.status),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    planId: text("plan_id").references(() => plans.id, { onDelete: "set null" }),
    apiId: text("api_id").references(() => apiCatalog.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull().default(0),
    currency: text("currency").notNull().default("USD"),
    paymentMethod: text("payment_method").notNull().default("sandbox"),
    paymentStatus: text("payment_status").notNull().default("pending"),
    orderStatus: text("order_status").notNull().default("pending"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_status_idx").on(t.paymentStatus),
    index("orders_created_idx").on(t.createdAt),
  ],
);

export const customerApiAccess = pgTable(
  "customer_api_access",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    grantedAt: timestamp("granted_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("customer_api_access_idx").on(t.userId, t.apiId),
    index("customer_api_access_api_idx").on(t.apiId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("sandbox"),
    providerReference: text("provider_reference"),
    amount: bigint("amount", { mode: "number" }).notNull().default(0),
    currency: text("currency").notNull().default("USD"),
    status: text("status").notNull().default("pending"),
    signature: text("signature"),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("payments_order_idx").on(t.orderId)],
);

export const creditBalances = pgTable(
  "credit_balances",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    balance: integer("balance").notNull().default(0),
    lifetimeGranted: integer("lifetime_granted").notNull().default(0),
    lifetimeConsumed: integer("lifetime_consumed").notNull().default(0),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
);

export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    balanceAfter: integer("balance_after").notNull().default(0),
    type: text("type").notNull().default("adjustment"),
    reason: text("reason").notNull(),
    apiId: text("api_id").references(() => apiCatalog.id, {
      onDelete: "set null",
    }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("credit_tx_user_idx").on(t.userId),
    index("credit_tx_created_idx").on(t.createdAt),
  ],
);

export const apiUsageLogs = pgTable(
  "api_usage_logs",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    apiKeyId: text("api_key_id").references(() => customerApiKeys.id, {
      onDelete: "set null",
    }),
    apiId: text("api_id").references(() => apiCatalog.id, { onDelete: "set null" }),
    apiSlug: text("api_slug"),
    endpoint: text("endpoint").notNull(),
    httpMethod: text("http_method").notNull().default("GET"),
    statusCode: integer("status_code").notNull().default(200),
    success: boolean("success").notNull().default(true),
    durationMs: integer("duration_ms").notNull().default(0),
    creditsUsed: integer("credits_used").notNull().default(0),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("usage_logs_user_idx").on(t.userId),
    index("usage_logs_api_idx").on(t.apiId),
    index("usage_logs_created_idx").on(t.createdAt),
    index("usage_logs_status_idx").on(t.statusCode),
  ],
);

export const apiRateLimits = pgTable(
  "api_rate_limits",
  {
    id: text("id").primaryKey(),
    scope: text("scope").notNull(),
    identifier: text("identifier").notNull(),
    windowStart: timestamp("window_start").notNull(),
    count: integer("count").notNull().default(0),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("rate_limit_scope_idx").on(t.scope, t.identifier, t.windowStart),
    index("rate_limit_window_idx").on(t.windowStart),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    type: text("type").notNull().default("info"),
    channel: text("channel").notNull().default("in_app"),
    read: boolean("read").notNull().default(false),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    severity: text("severity").notNull().default("info"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("audit_actor_idx").on(t.actorId),
    index("audit_action_idx").on(t.action),
    index("audit_created_idx").on(t.createdAt),
  ],
);

export const coupons = pgTable(
  "coupons",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    description: text("description"),
    type: text("type").notNull().default("percent"),
    value: integer("value").notNull().default(0),
    minAmount: integer("min_amount").notNull().default(0),
    maxDiscount: integer("max_discount"),
    startsAt: timestamp("starts_at"),
    expiresAt: timestamp("expires_at"),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    appliesTo: text("applies_to").notNull().default("all"),
    planIds: jsonb("plan_ids").notNull().default([]),
    apiIds: jsonb("api_ids").notNull().default([]),
    isPublic: boolean("is_public").notNull().default(false),
    terms: text("terms"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("coupons_status_idx").on(t.status),
    index("coupons_public_idx").on(t.isPublic),
  ],
);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    category: text("category").notNull().default("general"),
    message: text("message").notNull(),
    status: text("status").notNull().default("new"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("contact_messages_status_idx").on(t.status)],
);

export const customerPreferences = pgTable("customer_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  inAppNotifications: boolean("in_app_notifications").notNull().default(true),
  billingAlerts: boolean("billing_alerts").notNull().default(true),
  productUpdates: boolean("product_updates").notNull().default(false),
  weeklyDigest: boolean("weekly_digest").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const maintenanceSettings = pgTable("maintenance_settings", {
  id: text("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(false),
  title: text("title").notNull().default("Scheduled maintenance"),
  description: text("description").notNull(),
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  allowlistPaths: jsonb("allowlist_paths").notNull().default([]),
  endpointMessages: jsonb("endpoint_messages").notNull().default({}),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    category: text("category").notNull().default("general"),
    priority: text("priority").notNull().default("normal"),
    status: text("status").notNull().default("open"),
    reply: text("reply"),
    lastReplyAt: timestamp("last_reply_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("tickets_user_idx").on(t.userId)],
);

export const supportTicketMessages = pgTable(
  "support_ticket_messages",
  {
    id: text("id").primaryKey(),
    ticketId: text("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    authorRole: text("author_role").notNull().default("customer"),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("ticket_messages_ticket_idx").on(t.ticketId)],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    email: text("email"),
    success: boolean("success").notNull().default(false),
    reason: text("reason"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("login_attempts_identifier_idx").on(t.identifier),
    index("login_attempts_created_idx").on(t.createdAt),
  ],
);

export const emailLogs = pgTable(
  "email_logs",
  {
    id: text("id").primaryKey(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    template: text("template").notNull(),
    status: text("status").notNull().default("queued"),
    error: text("error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("email_logs_created_idx").on(t.createdAt)],
);

export const storageObjects = pgTable(
  "storage_objects",
  {
    id: text("id").primaryKey(),
    bucket: text("bucket").notNull(),
    path: text("path").notNull(),
    name: text("name").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull().default(0),
    contentType: text("content_type"),
    category: text("category").notNull().default("other"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("storage_path_idx").on(t.bucket, t.path)],
);

/**
 * Categories are data, not code: admins can add or remove them from the admin
 * panel and the catalogue reads them from this table at runtime.
 */
export const apiCategories = pgTable(
  "api_categories",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    icon: text("icon"),
    accent: text("accent"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("api_categories_status_idx").on(t.status)],
);

/** Per-API price, validity and usage allowance, managed by admins. */
export const apiPricing = pgTable(
  "api_pricing",
  {
    id: text("id").primaryKey(),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
    pricePaise: integer("price_paise").notNull().default(0),
    currency: text("currency").notNull().default("INR"),
    durationDays: integer("duration_days").notNull().default(30),
    requestQuota: integer("request_quota").notNull().default(10000),
    dailyLimit: integer("daily_limit").notNull().default(1000),
    monthlyLimit: integer("monthly_limit").notNull().default(10000),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("api_pricing_api_idx").on(t.apiId),
    index("api_pricing_status_idx").on(t.status),
  ],
);

/** Customer-specific overrides for API limits. */
export const customerApiLimits = pgTable(
  "customer_api_limits",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
    dailyLimit: integer("daily_limit"),
    monthlyLimit: integer("monthly_limit"),
    requestQuota: integer("request_quota"),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("customer_api_limits_idx").on(t.userId, t.apiId),
    index("customer_api_limits_user_idx").on(t.userId),
  ],
);

/** Wallet balance in paise (₹1 = 100 paise). */
export const walletBalances = pgTable(
  "wallet_balances",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    balance: integer("balance").notNull().default(0),
    lifetimeDeposited: integer("lifetime_deposited").notNull().default(0),
    lifetimeSpent: integer("lifetime_spent").notNull().default(0),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
);

/** Immutable wallet ledger. Balances are never edited in place. */
export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("deposit"),
    amount: integer("amount").notNull(),
    balanceAfter: integer("balance_after").notNull().default(0),
    status: text("status").notNull().default("completed"),
    referenceType: text("reference_type"),
    referenceId: text("reference_id"),
    description: text("description").notNull(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("wallet_tx_user_idx").on(t.userId),
    index("wallet_tx_created_idx").on(t.createdAt),
  ],
);

/** Manual UPI deposit submissions, approved by a payment admin. */
export const walletDeposits = pgTable(
  "wallet_deposits",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("INR"),
    method: text("method").notNull().default("upi"),
    utr: text("utr").notNull(),
    referenceId: text("reference_id"),
    screenshotPath: text("screenshot_path"),
    payerName: text("payer_name"),
    note: text("note"),
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at"),
    creditedAt: timestamp("credited_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("wallet_deposits_utr_idx").on(t.utr),
    index("wallet_deposits_user_idx").on(t.userId),
    index("wallet_deposits_status_idx").on(t.status),
  ],
);

/** Admin modules that can be granted to a role or an individual admin. */
export const adminModules = pgTable(
  "admin_modules",
  {
    key: text("key").primaryKey(),
    label: text("label").notNull(),
    description: text("description"),
    group: text("group").notNull().default("general"),
    ownerOnly: boolean("owner_only").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
);

/** Module grants per admin role. */
export const adminRoleModules = pgTable(
  "admin_role_modules",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(),
    moduleKey: text("module_key")
      .notNull()
      .references(() => adminModules.key, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_role_modules_idx").on(t.role, t.moduleKey)],
);

/** Per-admin module overrides (owner can grant extra modules to one admin). */
export const adminUserModules = pgTable(
  "admin_user_modules",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    moduleKey: text("module_key")
      .notNull()
      .references(() => adminModules.key, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_user_modules_idx").on(t.userId, t.moduleKey)],
);

/** IP addresses allowed to sign in as owner / admin. */
export const adminIpAllowlist = pgTable(
  "admin_ip_allowlist",
  {
    id: text("id").primaryKey(),
    ip: text("ip").notNull(),
    label: text("label"),
    scope: text("scope").notNull().default("all"),
    enabled: boolean("enabled").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("admin_ip_allowlist_scope_idx").on(t.scope)],
);

/** Responses actually observed from upstream providers, used to document APIs. */
export const apiObservedResponses = pgTable(
  "api_observed_responses",
  {
    id: text("id").primaryKey(),
    apiId: text("api_id")
      .notNull()
      .references(() => apiCatalog.id, { onDelete: "cascade" }),
    statusCode: integer("status_code").notNull(),
    contentType: text("content_type"),
    contentKind: text("content_kind").notNull().default("json"),
    responseSchema: jsonb("response_schema").notNull().default([]),
    sample: jsonb("sample"),
    fieldCount: integer("field_count").notNull().default(0),
    durationMs: integer("duration_ms").notNull().default(0),
    source: text("source").notNull().default("live"),
    isPublic: boolean("is_public").notNull().default(true),
    capturedAt: timestamp("captured_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("api_observed_api_idx").on(t.apiId),
    index("api_observed_captured_idx").on(t.capturedAt),
  ],
);

/** Login/security events surfaced to the owner (login notifications, lockouts). */
export const securityEvents = pgTable(
  "security_events",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    email: text("email"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    severity: text("severity").notNull().default("info"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("security_events_type_idx").on(t.type),
    index("security_events_created_idx").on(t.createdAt),
  ],
);

export type AdminRole = typeof adminRoles.$inferSelect;
export type ApiCategory = typeof apiCategories.$inferSelect;
export type ApiPricing = typeof apiPricing.$inferSelect;
export type WalletBalance = typeof walletBalances.$inferSelect;
export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type WalletDeposit = typeof walletDeposits.$inferSelect;
export type AdminModule = typeof adminModules.$inferSelect;
export type AdminIpAllowlist = typeof adminIpAllowlist.$inferSelect;
export type ApiObservedResponse = typeof apiObservedResponses.$inferSelect;
export type SecurityEvent = typeof securityEvents.$inferSelect;
export type ApiProvider = typeof apiProviders.$inferSelect;
export type ProviderCredential = typeof providerCredentials.$inferSelect;
export type ApiCatalogItem = typeof apiCatalog.$inferSelect;
export type CustomerApiKey = typeof customerApiKeys.$inferSelect;
export type Plan = typeof plans.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type CreditBalance = typeof creditBalances.$inferSelect;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type ApiUsageLog = typeof apiUsageLogs.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type SupportTicketMessage = typeof supportTicketMessages.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type CustomerPreference = typeof customerPreferences.$inferSelect;
export type LoginAttempt = typeof loginAttempts.$inferSelect;
export type EmailLog = typeof emailLogs.$inferSelect;
export type StorageObject = typeof storageObjects.$inferSelect;
export type MaintenanceSettings = typeof maintenanceSettings.$inferSelect;
