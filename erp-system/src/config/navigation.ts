import {
  LayoutDashboard,
  LogIn,
  Package,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Phase that will build this section. Items stay disabled until then. */
  phase: number;
  enabled: boolean;
};

export const navItems: NavItem[] = [
  { title: "تسجيل الدخول", href: "/login", icon: LogIn, phase: 1, enabled: false },
  { title: "المخزون", href: "/inventory", icon: Package, phase: 3, enabled: false },
  { title: "المبيعات", href: "/sales", icon: ShoppingCart, phase: 4, enabled: false },
  { title: "المشتريات", href: "/purchases", icon: Truck, phase: 5, enabled: false },
  { title: "لوحة التحكم", href: "/dashboard", icon: LayoutDashboard, phase: 6, enabled: false },
];
