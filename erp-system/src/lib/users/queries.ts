import "server-only";

import { db } from "@/lib/db";

export function listUsers() {
  return db.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      createdAt: true,
      role: { select: { id: true, name: true, description: true } },
    },
  });
}

export function listRoles() {
  return db.role.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      permissions: { select: { permission: { select: { key: true } } } },
    },
  });
}

/** Number of active admins other than the given user. */
export function countOtherActiveAdmins(exceptUserId: string) {
  return db.user.count({
    where: { id: { not: exceptUserId }, isActive: true, role: { name: "admin" } },
  });
}
