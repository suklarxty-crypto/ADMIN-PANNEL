"use client";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CreditCard,
  Database,
  FileText,
  Gauge,
  Globe,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  ListOrdered,
  Mail,
  Network,
  Percent,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sliders,
  Tags,
  Terminal,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon registry for the sidebar. The navigation configuration lives in a
 * plain (server-safe) module, so it can only carry serialisable data — the
 * actual icon components are resolved here on the client.
 */
export const NAV_ICONS: Record<string, LucideIcon> = {
  activity: Activity,
  alertTriangle: AlertTriangle,
  barChart3: BarChart3,
  bell: Bell,
  bookOpen: BookOpen,
  building2: Building2,
  creditCard: CreditCard,
  database: Database,
  fileText: FileText,
  gauge: Gauge,
  globe: Globe,
  keyRound: KeyRound,
  layoutDashboard: LayoutDashboard,
  lifeBuoy: LifeBuoy,
  listOrdered: ListOrdered,
  mail: Mail,
  network: Network,
  percent: Percent,
  receipt: Receipt,
  settings: Settings,
  shieldCheck: ShieldCheck,
  shoppingCart: ShoppingCart,
  sliders: Sliders,
  tags: Tags,
  terminal: Terminal,
  userCog: UserCog,
  users: Users,
  wallet: Wallet,
};

export function navIcon(name: string): LucideIcon {
  return NAV_ICONS[name] ?? Globe;
}
