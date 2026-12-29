/**
 * Role changes. No "server-only" import so integration tests can use it;
 * the database client is passed in.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { BUILT_IN_ROLES, LOCKED_ROLE } from "@/lib/auth/permissions";
import { normalizePermissions } from "@/lib/roles/rules";

/** A business rule was broken; `message` is safe to show to the user. */
export class RoleError extends Error {}

async function setPermissions(tx: Prisma.TransactionClient, roleId: number, keys: string[]) {
  const permissions = await tx.permission.findMany({ where: { key: { in: keys } }, select: { id: true } });
  await tx.rolePermission.deleteMany({ where: { roleId } });
  await tx.rolePermission.createMany({ data: permissions.map(({ id }) => ({ roleId, permissionId: id })) });
}

export async function createRole(db: PrismaClient, input: { name: string; label: string; permissions: string[] }) {
  const keys = normalizePermissions(input.permissions);
  if (keys.length === 0) throw new RoleError("اختر صلاحية واحدة على الأقل");

  return db.$transaction(async (tx) => {
    if (await tx.role.findUnique({ where: { name: input.name }, select: { id: true } })) {
      throw new RoleError("هذا المعرّف مستخدم لدور آخر");
    }
    if (await tx.role.findFirst({ where: { description: input.label }, select: { id: true } })) {
      throw new RoleError("يوجد دور بنفس الاسم");
    }
    const role = await tx.role.create({ data: { name: input.name, description: input.label } });
    await setPermissions(tx, role.id, keys);
    return role;
  });
}

export async function updateRole(db: PrismaClient, input: { id: number; label: string; permissions: string[] }) {
  const keys = normalizePermissions(input.permissions);
  if (keys.length === 0) throw new RoleError("اختر صلاحية واحدة على الأقل");

  return db.$transaction(async (tx) => {
    const role = await tx.role.findUnique({ where: { id: input.id } });
    if (!role) throw new RoleError("الدور غير موجود");
    if (role.name === LOCKED_ROLE) throw new RoleError("دور مدير النظام مقفل ولا يمكن تعديله");
    if (await tx.role.findFirst({ where: { description: input.label, id: { not: role.id } }, select: { id: true } })) {
      throw new RoleError("يوجد دور بنفس الاسم");
    }
    await tx.role.update({ where: { id: role.id }, data: { description: input.label } });
    await setPermissions(tx, role.id, keys);
    return role;
  });
}

export async function deleteRole(db: PrismaClient, id: number) {
  return db.$transaction(async (tx) => {
    const role = await tx.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
    if (!role) throw new RoleError("الدور غير موجود");
    if ((BUILT_IN_ROLES as string[]).includes(role.name)) throw new RoleError("لا يمكن حذف دور أساسي في النظام");
    if (role._count.users > 0) throw new RoleError(`لا يمكن حذف دور مسند إلى ${role._count.users} مستخدم. غيّر أدوارهم أولاً`);
    await tx.role.delete({ where: { id } }); // role_permissions cascade
  });
}
