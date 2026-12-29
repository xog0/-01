/**
 * Single source of truth for roles and permissions.
 * The seed copies this into the database; the app reads it back from there.
 * Safe to import from client components (no server code here).
 */

export const PERMISSIONS = {
  "users.read": "عرض المستخدمين والأدوار",
  "users.manage": "إضافة المستخدمين وتعديلهم",
  "inventory.read": "عرض المخزون",
  "inventory.create": "إضافة أصناف",
  "inventory.update": "تعديل الأصناف",
  "inventory.adjust": "تعديل أرصدة المخزون",
  "sales.read": "عرض فواتير البيع",
  "sales.create": "إنشاء فواتير البيع",
  "sales.return": "إنشاء مرتجعات البيع",
  "customers.read": "عرض العملاء",
  "customers.manage": "إدارة العملاء",
  "purchases.read": "عرض أوامر الشراء",
  "purchases.create": "إنشاء أوامر الشراء",
  "purchases.receive": "استلام أوامر الشراء",
  "suppliers.read": "عرض الموردين",
  "suppliers.manage": "إدارة الموردين",
  "reports.read": "عرض لوحة التحكم والتقارير",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const ROLES = {
  admin: {
    label: "مدير النظام",
    permissions: ALL_PERMISSIONS,
  },
  accountant: {
    label: "محاسب",
    permissions: [
      "inventory.read",
      "sales.read",
      "customers.read",
      "purchases.read",
      "suppliers.read",
      "reports.read",
    ],
  },
  storekeeper: {
    label: "أمين مخزن",
    permissions: [
      "inventory.read",
      "inventory.create",
      "inventory.update",
      "inventory.adjust",
      "purchases.read",
      "purchases.receive",
      "suppliers.read",
    ],
  },
  sales: {
    label: "مبيعات",
    permissions: [
      "inventory.read",
      "sales.read",
      "sales.create",
      "customers.read",
      "customers.manage",
    ],
  },
} as const satisfies Record<string, { label: string; permissions: readonly Permission[] }>;

export type RoleName = keyof typeof ROLES;

/** Modules shown as groups in the role editor, in display order. */
export const PERMISSION_MODULES = {
  users: "المستخدمون والأدوار",
  inventory: "المخزون",
  sales: "المبيعات",
  customers: "العملاء",
  purchases: "المشتريات",
  suppliers: "الموردون",
  reports: "التقارير",
} as const;

/** Roles defined in code. They cannot be deleted; "admin" cannot be edited either. */
export const BUILT_IN_ROLES = Object.keys(ROLES) as RoleName[];
export const LOCKED_ROLE = "admin";

/** Anything that carries a list of permission keys (e.g. the current user). */
export type HasPermissions = { permissions: readonly string[] };

/** True when the user holds the given permission. */
export function can(user: HasPermissions | null | undefined, permission: Permission) {
  return Boolean(user?.permissions.includes(permission));
}
