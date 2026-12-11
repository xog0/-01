"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";
import { dateSchema } from "@/lib/documents";

const schema = z.object({
  invoice_id: z.string().uuid(),
  amount: z.coerce.number().positive("المبلغ يجب أن يكون أكبر من صفر").multipleOf(0.01, "المبلغ بحد أقصى منزلتين عشريتين"),
  method: z.enum(["bank_transfer", "mada", "cash"]),
  paid_on: dateSchema,
  reference: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function recordPayment(_prev: { error?: string } | null, formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase.from("payments").insert({
    ...parsed.data, reference: parsed.data.reference || null, notes: parsed.data.notes || null, created_by: user.id,
  });
  if (error) return { error: dbError(error) };
  revalidatePath(`/invoices/${parsed.data.invoice_id}`);
  revalidatePath("/payments");
  redirect(withMessage(`/invoices/${parsed.data.invoice_id}`, "ok", "تم تسجيل الدفعة"));
}

export async function deletePayment(formData: FormData) {
  const { supabase, isAdmin } = await requireUser();
  const id = z.string().uuid().parse(formData.get("id"));
  const invoiceId = z.string().uuid().parse(formData.get("invoice_id"));
  if (!isAdmin) redirect(withMessage(`/invoices/${invoiceId}`, "error", "حذف الدفعات متاح للمدير فقط"));
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) redirect(withMessage(`/invoices/${invoiceId}`, "error", dbError(error)));
  revalidatePath(`/invoices/${invoiceId}`);
  redirect(withMessage(`/invoices/${invoiceId}`, "ok", "تم حذف الدفعة"));
}
