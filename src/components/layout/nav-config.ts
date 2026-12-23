export type NavItem = {
  label: string;
  href: string;
  /** Key of an icon in `nav-icons.ts` (serialisable: this module is server-safe). */
  icon: string;
  exact?: boolean;
  module?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: "layoutDashboard", module: "dashboard" },
      { label: "Analytics", href: "/admin/analytics", icon: "barChart3", module: "analytics" },
    ],
  },
  {
    label: "API Management",
    items: [
      { label: "API Catalog", href: "/admin/apis", icon: "globe", module: "apis" },
      { label: "Categories", href: "/admin/categories", icon: "tags", module: "categories" },
      { label: "Pricing & Limits", href: "/admin/pricing", icon: "sliders", module: "pricing" },
      { label: "API Endpoints", href: "/admin/endpoints", icon: "terminal", module: "apis" },
      { label: "API Keys", href: "/admin/api-keys", icon: "keyRound", module: "api-keys" },
      { label: "Providers", href: "/admin/providers", icon: "building2", module: "providers" },
      { label: "Provider Secrets", href: "/admin/provider-secrets", icon: "shieldCheck", module: "providers" },
      { label: "Documentation", href: "/admin/documentation", icon: "bookOpen", module: "documentation" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "shoppingCart", module: "orders" },
      { label: "Customers", href: "/admin/customers", icon: "users", module: "customers" },
      { label: "Subscriptions", href: "/admin/subscriptions", icon: "receipt", module: "subscriptions" },
      { label: "Plans", href: "/admin/plans", icon: "listOrdered", module: "pricing" },
      { label: "Coupons", href: "/admin/coupons", icon: "percent", module: "coupons" },
      { label: "Payments", href: "/admin/payments", icon: "creditCard", module: "payments" },
      { label: "Wallet Deposits", href: "/admin/deposits", icon: "wallet", module: "deposits" },
      { label: "Credits", href: "/admin/credits", icon: "gauge", module: "credits" },
    ],
  },
  {
    label: "Monitoring",
    items: [
      { label: "Request Logs", href: "/admin/logs", icon: "activity", module: "usage" },
      { label: "Error Logs", href: "/admin/error-logs", icon: "alertTriangle", module: "error-logs" },
      { label: "Usage Analytics", href: "/admin/usage", icon: "barChart3", module: "usage" },
      { label: "Security Center", href: "/admin/security", icon: "shieldCheck", module: "security" },
      { label: "IP Allowlist", href: "/admin/ip-allowlist", icon: "network", module: "ip-allowlist" },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: "fileText", module: "audit-logs" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Admin Accounts", href: "/admin/admins", icon: "userCog", module: "admins" },
      { label: "Firebase Storage", href: "/admin/storage", icon: "database", module: "storage" },
      { label: "Email Center", href: "/admin/emails", icon: "mail", module: "emails" },
      { label: "Notifications", href: "/admin/notifications", icon: "bell", module: "notifications" },
      { label: "Support Tickets", href: "/admin/support", icon: "lifeBuoy", module: "support" },
      { label: "Maintenance", href: "/admin/maintenance", icon: "sliders", module: "maintenance" },
      { label: "Settings", href: "/admin/settings", icon: "settings", module: "settings" },
    ],
  },
];

export const CUSTOMER_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "layoutDashboard", exact: true },
      { label: "My APIs", href: "/dashboard/apis", icon: "globe" },
      { label: "Marketplace", href: "/dashboard/marketplace", icon: "shoppingCart" },
      { label: "Wallet", href: "/dashboard/wallet", icon: "wallet" },
      { label: "API Keys", href: "/dashboard/api-keys", icon: "keyRound" },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Usage", href: "/dashboard/usage", icon: "activity" },
      { label: "Credits", href: "/dashboard/credits", icon: "gauge" },
      { label: "Orders", href: "/dashboard/orders", icon: "shoppingCart" },
      { label: "Subscriptions", href: "/dashboard/subscriptions", icon: "receipt" },
      { label: "Notifications", href: "/dashboard/notifications", icon: "bell" },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Documentation", href: "/dashboard/documentation", icon: "bookOpen" },
      { label: "Support", href: "/dashboard/support", icon: "lifeBuoy" },
      { label: "Profile", href: "/dashboard/profile", icon: "users" },
      { label: "Security", href: "/dashboard/security", icon: "shieldCheck" },
    ],
  },
];
