"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { supplierSchema, updateSupplierSchema } from "@/lib/purchases/schemas";

export type SupplierActionState = {
  error?: string;
  success?: string;
  values?: Record<string, string>;
};

const FORBIDDEN: SupplierActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };

function fail(error: string, formData: FormData): SupplierActionState {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === "string") values[key] = value;
  return { error, values };
}

export async function createSupplierAction(_prev: SupplierActionState, formData: FormData): Promise<SupplierActionState> {
  if (!(await userWithPermission("suppliers.manage"))) return FORBIDDEN;

  const parsed = supplierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", formData);

  await db.supplier.create({ data: parsed.data });
  revalidatePath("/suppliers");
  return { success: `تمت إضافة المورّد "${parsed.data.name}"` };
}

export async function updateSupplierAction(_prev: SupplierActionState, formData: FormData): Promise<SupplierActionState> {
  if (!(await userWithPermission("suppliers.manage"))) return FORBIDDEN;

  const parsed = updateSupplierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", formData);
  const { id, ...data } = parsed.data;

  try {
    await db.supplier.update({ where: { id }, data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return fail("المورّد غير موجود", formData);
    }
    throw error;
  }
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

/** Suppliers with purchase orders cannot be deleted: their history must stay. */
export async function deleteSupplierAction(_prev: SupplierActionState, formData: FormData): Promise<SupplierActionState> {
  if (!(await userWithPermission("suppliers.manage"))) return FORBIDDEN;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "بيانات غير صالحة" };

  const supplier = await db.supplier.findUnique({
    where: { id },
    select: { _count: { select: { orders: true } } },
  });
  if (!supplier) return { error: "المورّد غير موجود" };
  if (supplier._count.orders > 0) return { error: "لا يمكن حذف مورّد له أوامر شراء" };

  await db.supplier.delete({ where: { id } });
  revalidatePath("/suppliers");
  redirect("/suppliers");
}
