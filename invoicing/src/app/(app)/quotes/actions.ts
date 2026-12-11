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
  valid_until: dateSchema,
  notes: z.string().max(5000).optional(),
  terms: z.string().max(5000).optional(),
});

export async function saveQuote(_prev: { error?: string } | null, formData: FormData) {
  const { supabase } = await requireUser();
  const header = headerSchema.safeParse(Object.fromEntries(formData));
  if (!header.success) return { error: header.error.issues[0].message };
  if (header.data.valid_until < header.data.issue_date) return { error: "تاريخ الصلاحية يجب أن يكون بعد تاريخ العرض" };
  const items = parseItems(formData.get("items"));
  if ("error" in items) return { error: items.error };

  const id = formData.get("id")?.toString() || null;
  const { data, error } = await supabase.rpc("save_quote", { p_id: id, p_header: header.data, p_items: items.items });
  if (error) return { error: dbError(error) };
  revalidatePath("/quotes");
  redirect(withMessage(`/quotes/${data}`, "ok", "تم حفظ عرض السعر"));
}

const STATUS = z.enum(["sent", "accepted", "rejected", "draft"]);

export async function setQuoteStatus(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const status = STATUS.parse(formData.get("status"));
  const { error } = await supabase.from("quotes").update({ status }).eq("id", id).neq("status", "converted");
  if (error) redirect(withMessage(`/quotes/${id}`, "error", dbError(error)));
  revalidatePath(`/quotes/${id}`);
  redirect(withMessage(`/quotes/${id}`, "ok", "تم تحديث الحالة"));
}

export async function convertQuote(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { data, error } = await supabase.rpc("convert_quote_to_invoice", { p_quote_id: id });
  if (error) redirect(withMessage(`/quotes/${id}`, "error", dbError(error)));
  revalidatePath("/invoices");
  redirect(withMessage(`/invoices/${data}`, "ok", "تم إنشاء الفاتورة من عرض السعر — راجعها ثم أصدرها"));
}

export async function duplicateQuote(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { data, error } = await supabase.rpc("duplicate_quote", { p_id: id });
  if (error) redirect(withMessage(`/quotes/${id}`, "error", dbError(error)));
  redirect(withMessage(`/quotes/${data}/edit`, "ok", "تم نسخ عرض السعر"));
}

export async function deleteQuote(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { error, count } = await supabase.from("quotes").delete({ count: "exact" }).eq("id", id);
  if (error || !count) redirect(withMessage(`/quotes/${id}`, "error", error ? dbError(error) : "يمكن حذف المسودات فقط"));
  revalidatePath("/quotes");
  redirect(withMessage("/quotes", "ok", "تم الحذف"));
}
