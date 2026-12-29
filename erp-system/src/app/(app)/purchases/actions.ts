"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  PurchaseError,
  receivePurchaseOrder,
} from "@/lib/purchases/posting";
import {
  createPurchaseOrderSchema,
  purchaseIdSchema,
  receivePurchaseOrderSchema,
} from "@/lib/purchases/schemas";

export type PurchaseActionState = { error?: string; success?: string };

const FORBIDDEN: PurchaseActionState = { error: "ليس لديك صلاحية لهذا الإجراء" };
const firstError = (error: { issues: { message: string }[] }) => error.issues[0]?.message ?? "بيانات غير صالحة";

export async function createPurchaseOrderAction(
  _prev: PurchaseActionState,
  formData: FormData,
): Promise<PurchaseActionState> {
  const user = await userWithPermission("purchases.create");
  if (!user) return FORBIDDEN;

  const parsed = createPurchaseOrderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  let orderId: number;
  try {
    orderId = (await createPurchaseOrder(db, { ...parsed.data, userId: user.id })).id;
  } catch (error) {
    if (error instanceof PurchaseError) return { error: error.message };
    throw error;
  }

  revalidatePath("/purchases");
  redirect(`/purchases/${orderId}`);
}

export async function receivePurchaseOrderAction(
  _prev: PurchaseActionState,
  formData: FormData,
): Promise<PurchaseActionState> {
  const user = await userWithPermission("purchases.receive");
  if (!user) return FORBIDDEN;

  const parsed = receivePurchaseOrderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    await receivePurchaseOrder(db, { ...parsed.data, userId: user.id });
  } catch (error) {
    if (error instanceof PurchaseError) return { error: error.message };
    throw error;
  }

  revalidatePath(`/purchases/${parsed.data.id}`);
  revalidatePath("/purchases");
  revalidatePath("/inventory");
  // The action card disappears once the order is not OPEN, so the page shows the confirmation.
  redirect(`/purchases/${parsed.data.id}?done=received`);
}

export async function cancelPurchaseOrderAction(
  _prev: PurchaseActionState,
  formData: FormData,
): Promise<PurchaseActionState> {
  if (!(await userWithPermission("purchases.create"))) return FORBIDDEN;

  const parsed = purchaseIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    await cancelPurchaseOrder(db, parsed.data.id);
  } catch (error) {
    if (error instanceof PurchaseError) return { error: error.message };
    throw error;
  }

  revalidatePath(`/purchases/${parsed.data.id}`);
  revalidatePath("/purchases");
  redirect(`/purchases/${parsed.data.id}?done=cancelled`);
}
