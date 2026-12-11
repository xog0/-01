"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";

const opt = z.string().trim().transform((v) => (v === "" ? null : v)).nullable().optional();

const schema = z.object({
  type: z.enum(["company", "individual"]),
  name_ar: z.string().trim().min(1, "الاسم بالعربية مطلوب").max(200),
  name_en: opt,
  vat_number: opt.refine((v) => !v || /^3\d{13}3$/.test(v), "الرقم الضريبي: 15 رقمًا يبدأ وينتهي بـ 3"),
  cr_number: opt.refine((v) => !v || /^\d{10}$/.test(v), "السجل التجاري: 10 أرقام"),
  address_ar: opt, address_en: opt, city: opt, postal_code: opt,
  phone: opt.refine((v) => !v || /^\+?[0-9\s-]{7,20}$/.test(v), "رقم الجوال غير صحيح"),
  email: opt.refine((v) => !v || z.email().safeParse(v).success, "البريد الإلكتروني غير صحيح"),
  reminders_enabled: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  notes: opt,
}).superRefine((d, ctx) => {
  if (d.type === "company") {
    if (!d.vat_number) ctx.addIssue({ code: "custom", path: ["vat_number"], message: "الرقم الضريبي إلزامي للشركات" });
    if (!d.cr_number) ctx.addIssue({ code: "custom", path: ["cr_number"], message: "السجل التجاري إلزامي للشركات" });
  }
});

export type FormState = { error?: string; fields?: Record<string, string> } | null;

export async function saveCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const id = formData.get("id")?.toString() || null;
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => i.message).join("، ") };
  }

  let customerId = id;
  if (id) {
    const { error } = await supabase.from("customers").update(parsed.data).eq("id", id);
    if (error) return { error: dbError(error) };
  } else {
    const { data, error } = await supabase.from("customers")
      .insert({ ...parsed.data, created_by: user.id }).select("id").single();
    if (error) return { error: dbError(error) };
    customerId = data.id;
  }
  revalidatePath("/customers");
  const back = formData.get("return_to")?.toString();
  redirect(back && back.startsWith("/") && !back.startsWith("//") ? back : `/customers/${customerId}?ok=${encodeURIComponent("تم الحفظ")}`);
}

export async function deleteCustomer(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { error, count } = await supabase.from("customers").delete({ count: "exact" }).eq("id", id);
  if (error) redirect(withMessage(`/customers/${id}`, "error", dbError(error)));
  if (!count) redirect(withMessage(`/customers/${id}`, "error", "الحذف متاح للمدير فقط"));
  revalidatePath("/customers");
  redirect(withMessage("/customers", "ok", "تم حذف العميل"));
}
