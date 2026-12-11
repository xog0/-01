"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";
import { dateSchema, parseItems } from "@/lib/documents";

const schema = z.object({
  title: z.string().trim().min(2, "اسم القالب مطلوب").max(200),
  customer_id: z.string().uuid("اختر العميل"),
  frequency: z.enum(["monthly", "quarterly", "yearly"]),
  start_date: dateSchema,
  end_date: z.union([dateSchema, z.literal("")]).transform((v) => v || null),
  due_days: z.coerce.number().int().min(0).max(365),
  auto_send: z.preprocess((v) => v === "send", z.boolean()),
  notes: z.string().max(5000).optional(),
  terms: z.string().max(5000).optional(),
});

export async function saveRecurring(_prev: { error?: string } | null, formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.end_date && parsed.data.end_date < parsed.data.start_date) return { error: "تاريخ الانتهاء قبل تاريخ البداية" };
  const items = parseItems(formData.get("items"));
  if ("error" in items) return { error: items.error };

  const id = formData.get("id")?.toString() || null;
  const row = { ...parsed.data, items: items.items };
  const res = id
    ? await supabase.from("recurring_invoices").update(row).eq("id", id).select("id").single()
    : await supabase.from("recurring_invoices").insert({ ...row, created_by: user.id }).select("id").single();
  if (res.error) return { error: dbError(res.error) };
  revalidatePath("/recurring");
  redirect(withMessage(`/recurring/${res.data.id}`, "ok", "تم حفظ القالب"));
}

export async function toggleRecurring(formData: FormData) {
  const { supabase } = await requireUser();
  const id = z.string().uuid().parse(formData.get("id"));
  const active = formData.get("active") === "true";
  const { error } = await supabase.from("recurring_invoices").update({ is_active: active }).eq("id", id);
  if (error) redirect(withMessage(`/recurring/${id}`, "error", dbError(error)));
  revalidatePath("/recurring");
  redirect(withMessage(`/recurring/${id}`, "ok", active ? "تم تفعيل القالب" : "تم إيقاف القالب"));
}

export async function deleteRecurring(formData: FormData) {
  const { supabase } = await requireUser();
  const id = z.string().uuid().parse(formData.get("id"));
  const { error } = await supabase.from("recurring_invoices").delete().eq("id", id);
  if (error) redirect(withMessage(`/recurring/${id}`, "error", dbError(error)));
  revalidatePath("/recurring");
  redirect(withMessage("/recurring", "ok", "تم حذف القالب (الفواتير المنشأة سابقًا لا تتأثر)"));
}
