"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { userWithPermission } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { postSalesInvoice, SalesError } from "@/lib/sales/posting";
import { postSalesReturn, ReturnError } from "@/lib/sales/returns";
import { createInvoiceSchema, createReturnSchema } from "@/lib/sales/schemas";

export type InvoiceActionState = { error?: string };

export async function createInvoiceAction(
  _prev: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const user = await userWithPermission("sales.create");
  if (!user) return { error: "ليس لديك صلاحية لهذا الإجراء" };

  const parsed = createInvoiceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  const { customerId, items, discount, note } = parsed.data;

  let invoiceId: number;
  try {
    const invoice = await postSalesInvoice(db, {
      customerId,
      items,
      discountCents: discount,
      note,
      userId: user.id,
    });
    invoiceId = invoice.id;
  } catch (error) {
    if (error instanceof SalesError) return { error: error.message };
    throw error;
  }

  revalidatePath("/sales");
  revalidatePath("/inventory");
  redirect(`/sales/${invoiceId}`);
}

export async function createReturnAction(
  _prev: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const user = await userWithPermission("sales.return");
  if (!user) return { error: "ليس لديك صلاحية لهذا الإجراء" };

  const parsed = createReturnSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };

  let returnId: number;
  try {
    returnId = (await postSalesReturn(db, { ...parsed.data, userId: user.id })).id;
  } catch (error) {
    if (error instanceof ReturnError) return { error: error.message };
    throw error;
  }

  revalidatePath(`/sales/${parsed.data.invoiceId}`);
  revalidatePath("/sales/returns");
  revalidatePath("/inventory");
  redirect(`/sales/returns/${returnId}?done=created`);
}
