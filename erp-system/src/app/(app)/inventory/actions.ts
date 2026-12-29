"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { adjustStock, createProduct, isUniqueViolation } from "@/lib/inventory/mutations";
import {
  adjustStockSchema,
  createCategorySchema,
  createProductSchema,
  updateProductSchema,
} from "@/lib/inventory/schemas";

export type ActionState = {
  error?: string;
  success?: string;
  /** Submitted values, sent back on error so the form is not wiped. */
  values?: Record<string, string>;
};

const FORBIDDEN: ActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };
const firstError = (error: { issues: { message: string }[] }) =>
  error.issues[0]?.message ?? "بيانات غير صالحة";

/** Error result that keeps what the user typed. */
function fail(error: string, formData: FormData): ActionState {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === "string") values[key] = value;
  return { error, values };
}

async function categoryExists(id: number) {
  return Boolean(await db.category.findUnique({ where: { id }, select: { id: true } }));
}

export async function createProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await userWithPermission("inventory.create");
  if (!user) return FORBIDDEN;

  const parsed = createProductSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error), formData);
  if (!(await categoryExists(parsed.data.categoryId))) return fail("التصنيف غير موجود", formData);

  let productId: number;
  try {
    productId = (await createProduct(parsed.data, user.id)).id;
  } catch (error) {
    if (isUniqueViolation(error)) return fail("كود الصنف مستخدم بالفعل", formData);
    throw error;
  }

  revalidatePath("/inventory");
  redirect(`/inventory/${productId}`);
}

export async function updateProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await userWithPermission("inventory.update"))) return FORBIDDEN;

  const parsed = updateProductSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(firstError(parsed.error), formData);
  const { id, costPrice, sellPrice, ...fields } = parsed.data;
  if (!(await categoryExists(fields.categoryId))) return fail("التصنيف غير موجود", formData);

  try {
    // Stock is deliberately not editable here: it changes only through movements.
    await db.product.update({
      where: { id },
      data: { ...fields, costPrice: new Prisma.Decimal(costPrice), sellPrice: new Prisma.Decimal(sellPrice) },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return fail("كود الصنف مستخدم بالفعل", formData);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return fail("الصنف غير موجود", formData);
    }
    throw error;
  }

  revalidatePath("/inventory");
  redirect(`/inventory/${id}`);
}

export async function adjustStockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await userWithPermission("inventory.adjust");
  if (!user) return FORBIDDEN;

  const parsed = adjustStockSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { productId, countedQty, reason } = parsed.data;

  let delta: number;
  try {
    delta = await adjustStock(productId, countedQty, reason, user.id);
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") return { error: "الصنف غير موجود" };
    throw error;
  }

  revalidatePath(`/inventory/${productId}`);
  revalidatePath("/inventory");
  if (delta === 0) return { success: "الرصيد مطابق، لم يتغير شيء" };
  return { success: `تم تعديل الرصيد (${delta > 0 ? "+" : ""}${delta})` };
}

export async function createCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await userWithPermission("inventory.create"))) return FORBIDDEN;

  const parsed = createCategorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    await db.category.create({ data: parsed.data });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "هذا التصنيف موجود بالفعل" };
    throw error;
  }

  revalidatePath("/inventory/categories");
  return { success: `تمت إضافة التصنيف "${parsed.data.name}"` };
}
