"use server";

import { revalidatePath } from "next/cache";

import { hashPassword } from "@/lib/auth/password";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { countOtherActiveAdmins } from "@/lib/users/queries";
import { changeRoleSchema, createUserSchema, setActiveSchema } from "@/lib/users/schemas";

export type ActionState = {
  error?: string;
  success?: string;
  /** Submitted values (never the password), sent back on error. */
  values?: { name?: string; email?: string; roleId?: string };
};

const FORBIDDEN: ActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };

/** Every action re-checks the permission: hiding a button is not protection. */
async function requireManager() {
  const user = await requireUser();
  return can(user, "users.manage") ? user : null;
}

async function isAdminRole(roleId: number | null | undefined) {
  if (!roleId) return false;
  const role = await db.role.findUnique({ where: { id: roleId }, select: { name: true } });
  return role?.name === "admin";
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireManager())) return FORBIDDEN;

  const parsed = createUserSchema.safeParse(Object.fromEntries(formData));
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    roleId: String(formData.get("roleId") ?? ""),
  };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة", values };
  const { name, email, password, roleId } = parsed.data;

  const [existing, role] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { id: true } }),
    db.role.findUnique({ where: { id: roleId }, select: { id: true } }),
  ]);
  if (existing) return { error: "هذا البريد مستخدم بالفعل", values };
  if (!role) return { error: "الدور غير موجود", values };

  await db.user.create({
    data: { name, email, roleId, passwordHash: await hashPassword(password) },
  });

  revalidatePath("/users");
  return { success: `تمت إضافة ${name}` };
}

export async function changeRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const manager = await requireManager();
  if (!manager) return FORBIDDEN;

  const parsed = changeRoleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  const { userId, roleId } = parsed.data;

  if (userId === manager.id) return { error: "لا يمكنك تغيير دورك بنفسك" };

  const [target, newRole] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { roleId: true, isActive: true } }),
    db.role.findUnique({ where: { id: roleId }, select: { name: true } }),
  ]);
  if (!target) return { error: "المستخدم غير موجود" };
  if (!newRole) return { error: "الدور غير موجود" };

  const losesAdmin = (await isAdminRole(target.roleId)) && newRole.name !== "admin";
  if (losesAdmin && target.isActive && (await countOtherActiveAdmins(userId)) === 0) {
    return { error: "يجب أن يبقى مدير نظام واحد على الأقل" };
  }

  await db.user.update({ where: { id: userId }, data: { roleId } });
  revalidatePath("/users");
  return { success: "تم تغيير الدور" };
}

export async function setActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const manager = await requireManager();
  if (!manager) return FORBIDDEN;

  const parsed = setActiveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "بيانات غير صالحة" };
  const { userId, isActive } = parsed.data;

  if (userId === manager.id) return { error: "لا يمكنك تعطيل حسابك بنفسك" };

  const target = await db.user.findUnique({ where: { id: userId }, select: { roleId: true } });
  if (!target) return { error: "المستخدم غير موجود" };

  if (!isActive && (await isAdminRole(target.roleId)) && (await countOtherActiveAdmins(userId)) === 0) {
    return { error: "يجب أن يبقى مدير نظام واحد على الأقل" };
  }

  await db.user.update({ where: { id: userId }, data: { isActive } });
  revalidatePath("/users");
  return { success: isActive ? "تم تفعيل الحساب" : "تم تعطيل الحساب" };
}
