import "server-only";

import { db } from "@/lib/db";

export async function listRolesWithCounts() {
  const roles = await db.role.findMany({
    orderBy: { id: "asc" },
    include: {
      _count: { select: { users: true } },
      permissions: { select: { permission: { select: { key: true } } } },
    },
  });
  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    label: r.description,
    users: r._count.users,
    permissions: r.permissions.map((p) => p.permission.key),
  }));
}

export async function getRole(id: number) {
  const role = await db.role.findUnique({
    where: { id },
    include: {
      _count: { select: { users: true } },
      permissions: { select: { permission: { select: { key: true } } } },
    },
  });
  if (!role) return null;
  return {
    id: role.id,
    name: role.name,
    label: role.description,
    users: role._count.users,
    permissions: role.permissions.map((p) => p.permission.key),
  };
}
