"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { customerSchema, updateCustomerSchema } from "@/lib/sales/schemas";

export type CustomerActionState = {
  error?: string;
  success?: string;
  values?: Record<string, string>;
};

const FORBIDDEN: CustomerActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };

function fail(error: string, formData: FormData): CustomerActionState {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === "string") values[key] = value;
  return { error, values };
}

export async function createCustomerAction(_prev: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  if (!(await userWithPermission("customers.manage"))) return FORBIDDEN;

  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", formData);

  await db.customer.create({ data: parsed.data });
  revalidatePath("/customers");
  return { success: `تمت إضافة العميل "${parsed.data.name}"` };
}

export async function updateCustomerAction(_prev: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  if (!(await userWithPermission("customers.manage"))) return FORBIDDEN;

  const parsed = updateCustomerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", formData);
  const { id, ...data } = parsed.data;

  try {
    await db.customer.update({ where: { id }, data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return fail("العميل غير موجود", formData);
    }
    throw error;
  }
  revalidatePath("/customers");
  redirect("/customers");
}

/** Customers with invoices cannot be deleted: their history must stay. */
export async function deleteCustomerAction(_prev: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  if (!(await userWithPermission("customers.manage"))) return FORBIDDEN;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "بيانات غير صالحة" };

  const customer = await db.customer.findUnique({
    where: { id },
    select: { _count: { select: { invoices: true } } },
  });
  if (!customer) return { error: "العميل غير موجود" };
  if (customer._count.invoices > 0) return { error: "لا يمكن حذف عميل له فواتير" };

  await db.customer.delete({ where: { id } });
  revalidatePath("/customers");
  redirect("/customers");
}
