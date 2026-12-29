"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { createRole, deleteRole, RoleError, updateRole } from "@/lib/roles/mutations";
import { createRoleSchema, readRoleForm, updateRoleSchema } from "@/lib/roles/schemas";

/** The role form is controlled, so it keeps its values after an error by itself. */
export type RoleActionState = { error?: string };

const FORBIDDEN: RoleActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };

export async function createRoleAction(_prev: RoleActionState, formData: FormData): Promise<RoleActionState> {
  if (!(await userWithPermission("users.manage"))) return FORBIDDEN;

  const form = readRoleForm(formData);
  const parsed = createRoleSchema.safeParse(form);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };

  let roleId: number;
  try {
    roleId = (await createRole(db, parsed.data)).id;
  } catch (error) {
    if (error instanceof RoleError) return { error: error.message };
    throw error;
  }
  revalidatePath("/roles");
  revalidatePath("/users");
  redirect(`/roles/${roleId}?done=created`);
}

export async function updateRoleAction(_prev: RoleActionState, formData: FormData): Promise<RoleActionState> {
  if (!(await userWithPermission("users.manage"))) return FORBIDDEN;

  const form = readRoleForm(formData);
  const parsed = updateRoleSchema.safeParse(form);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };

  try {
    await updateRole(db, parsed.data);
  } catch (error) {
    if (error instanceof RoleError) return { error: error.message };
    throw error;
  }
  revalidatePath("/roles");
  revalidatePath("/users");
  redirect(`/roles/${parsed.data.id}?done=updated`);
}

export async function deleteRoleAction(_prev: RoleActionState, formData: FormData): Promise<RoleActionState> {
  if (!(await userWithPermission("users.manage"))) return FORBIDDEN;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "بيانات غير صالحة" };

  try {
    await deleteRole(db, id);
  } catch (error) {
    if (error instanceof RoleError) return { error: error.message };
    throw error;
  }
  revalidatePath("/roles");
  revalidatePath("/users");
  redirect("/roles?done=deleted");
}
