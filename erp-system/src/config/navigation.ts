import {
  LayoutDashboard,
  Package,
  ShieldCheck,
  Factory,
  ShoppingCart,
  Truck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/lib/auth/permissions";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Users without this permission do not see the link. */
  permission: Permission;
  /** Phase that builds this section. Items stay disabled until then. */
  phase: number;
  enabled: boolean;
};

export const navItems: NavItem[] = [
  { title: "المخزون", href: "/inventory", icon: Package, permission: "inventory.read", phase: 3, enabled: true },
  { title: "المبيعات", href: "/sales", icon: ShoppingCart, permission: "sales.read", phase: 4, enabled: true },
  { title: "العملاء", href: "/customers", icon: UserRound, permission: "customers.read", phase: 4, enabled: true },
  { title: "المشتريات", href: "/purchases", icon: Truck, permission: "purchases.read", phase: 5, enabled: true },
  { title: "الموردون", href: "/suppliers", icon: Factory, permission: "suppliers.read", phase: 5, enabled: true },
  { title: "لوحة التحكم", href: "/dashboard", icon: LayoutDashboard, permission: "reports.read", phase: 6, enabled: true },
  { title: "المستخدمون", href: "/users", icon: Users, permission: "users.read", phase: 2, enabled: true },
  { title: "الأدوار", href: "/roles", icon: ShieldCheck, permission: "users.read", phase: 2, enabled: true },
];
