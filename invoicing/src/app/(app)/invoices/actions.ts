"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";
import { dateSchema, parseItems } from "@/lib/documents";

const headerSchema = z.object({
  customer_id: z.string().uuid("اختر العميل"),
  issue_date: dateSchema,
  due_date: dateSchema,
  notes: z.string().max(5000).optional(),
  terms: z.string().max(5000).optional(),
});

export async function saveInvoice(_prev: { error?: string } | null, formData: FormData) {
  const { supabase } = await requireUser();
  const header = headerSchema.safeParse(Object.fromEntries(formData));
  if (!header.success) return { error: header.error.issues[0].message };
  if (header.data.due_date < header.data.issue_date) return { error: "تاريخ الاستحقاق يجب أن يكون بعد تاريخ الفاتورة" };
  const items = parseItems(formData.get("items"));
  if ("error" in items) return { error: items.error };

  const id = formData.get("id")?.toString() || null;
  const { data, error } = await supabase.rpc("save_invoice", { p_id: id, p_header: header.data, p_items: items.items });
  if (error) return { error: dbError(error) };
  revalidatePath("/invoices");
  redirect(withMessage(`/invoices/${data}`, "ok", "تم حفظ مسودة الفاتورة"));
}

export async function issueInvoice(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { data, error } = await supabase.rpc("issue_invoice", { p_id: id });
  if (error) redirect(withMessage(`/invoices/${id}`, "error", dbError(error)));
  revalidatePath("/invoices");
  redirect(withMessage(`/invoices/${id}`, "ok", `تم إصدار الفاتورة رقم ${data}`));
}

export async function markInvoiceSent(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { error } = await supabase.from("invoices").update({ status: "sent" }).eq("id", id).in("status", ["issued", "overdue"]);
  if (error) redirect(withMessage(`/invoices/${id}`, "error", dbError(error)));
  revalidatePath(`/invoices/${id}`);
  redirect(withMessage(`/invoices/${id}`, "ok", "تم وسم الفاتورة كمُرسلة"));
}

export async function duplicateInvoice(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { data, error } = await supabase.rpc("duplicate_invoice", { p_id: id });
  if (error) redirect(withMessage(`/invoices/${id}`, "error", dbError(error)));
  redirect(withMessage(`/invoices/${data}/edit`, "ok", "تم نسخ الفاتورة كمسودة جديدة"));
}

export async function deleteInvoice(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { error, count } = await supabase.from("invoices").delete({ count: "exact" }).eq("id", id);
  if (error || !count) redirect(withMessage(`/invoices/${id}`, "error", error ? dbError(error) : "يمكن حذف المسودات فقط"));
  revalidatePath("/invoices");
  redirect(withMessage("/invoices", "ok", "تم حذف المسودة"));
}

const creditSchema = z.object({
  invoice_id: z.string().uuid(),
  reason: z.string().trim().min(3, "اذكر سبب الإشعار الدائن").max(1000),
  mode: z.enum(["full", "partial"]),
});

export async function createCreditNote(_prev: { error?: string } | null, formData: FormData) {
  const { supabase } = await requireUser();
  const parsed = creditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { invoice_id, reason, mode } = parsed.data;

  let lines: { invoice_item_id: string; quantity: number }[] | null = null;
  if (mode === "partial") {
    lines = [];
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("qty_")) continue;
      const q = Number(value);
      if (!Number.isFinite(q) || q < 0) return { error: "كمية غير صالحة" };
      if (q > 0) lines.push({ invoice_item_id: key.slice(4), quantity: q });
    }
    if (!lines.length) return { error: "حدد كمية مرتجعة لبند واحد على الأقل" };
  }

  const { data, error } = await supabase.rpc("create_credit_note", { p_invoice_id: invoice_id, p_reason: reason, p_lines: lines });
  if (error) return { error: dbError(error) };
  revalidatePath(`/invoices/${invoice_id}`);
  redirect(withMessage(`/credit-notes/${data}`, "ok", "تم إصدار الإشعار الدائن"));
}
