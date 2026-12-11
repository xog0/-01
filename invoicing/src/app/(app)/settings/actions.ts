"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";

const opt = z.string().trim().transform((v) => (v === "" ? null : v)).nullable().optional();

const companySchema = z.object({
  name_ar: z.string().trim().min(1, "اسم المنشأة بالعربية مطلوب"),
  name_en: z.string().trim().min(1, "اسم المنشأة بالإنجليزية مطلوب"),
  vat_number: z.string().trim().regex(/^3\d{13}3$/, "الرقم الضريبي: 15 رقمًا يبدأ وينتهي بـ 3"),
  cr_number: opt.refine((v) => !v || /^\d{10}$/.test(v), "السجل التجاري: 10 أرقام"),
  address_ar: opt, address_en: opt, city_ar: opt, city_en: opt, postal_code: opt,
  phone: opt, email: opt, website: opt, bank_name: opt, account_holder: opt,
  iban: z.string().trim().transform((v) => v.replace(/\s+/g, "").toUpperCase())
    .refine((v) => v === "" || /^SA\d{22}$/.test(v), "الآيبان: SA متبوعًا بـ 22 رقمًا")
    .transform((v) => (v === "" ? null : v)),
  default_terms: opt, default_notes: opt,
  quote_validity_days: z.coerce.number().int().min(1).max(365),
  payment_terms_days: z.coerce.number().int().min(0).max(365),
});

export async function saveCompany(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = companySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(withMessage("/settings", "error", parsed.error.issues.map((i) => i.message).join("، ")));
  const { error } = await supabase.from("company_settings").update(parsed.data).eq("id", true);
  if (error) redirect(withMessage("/settings", "error", dbError(error)));
  revalidatePath("/", "layout");
  redirect(withMessage("/settings", "ok", "تم حفظ الإعدادات"));
}

const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function uploadLogo(formData: FormData) {
  const { supabase } = await requireAdmin();
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) redirect(withMessage("/settings", "error", "اختر ملف الشعار"));
  const ext = LOGO_TYPES[file.type];
  if (!ext) redirect(withMessage("/settings", "error", "الصيغ المسموحة: PNG أو JPG أو WEBP"));
  if (file.size > 2 * 1024 * 1024) redirect(withMessage("/settings", "error", "الحد الأقصى لحجم الشعار 2 ميجابايت"));

  const path = `logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("logos").upload(path, file, { contentType: file.type, upsert: false });
  if (error) redirect(withMessage("/settings", "error", "تعذّر رفع الشعار"));
  const { data: old } = await supabase.from("company_settings").select("logo_path").single();
  await supabase.from("company_settings").update({ logo_path: path }).eq("id", true);
  if (old?.logo_path) await supabase.storage.from("logos").remove([old.logo_path]);
  redirect(withMessage("/settings", "ok", "تم رفع الشعار"));
}

export async function removeLogo() {
  const { supabase } = await requireAdmin();
  const { data: old } = await supabase.from("company_settings").select("logo_path").single();
  await supabase.from("company_settings").update({ logo_path: null }).eq("id", true);
  if (old?.logo_path) await supabase.storage.from("logos").remove([old.logo_path]);
  redirect(withMessage("/settings", "ok", "تم حذف الشعار"));
}

const remindersSchema = z.object({
  reminders_enabled: z.preprocess((v) => v === "on", z.boolean()),
  reminder_days_before: z.coerce.number().int().min(0, "أيام التذكير المسبق بين 0 و60").max(60, "أيام التذكير المسبق بين 0 و60"),
  reminder_on_due_date: z.preprocess((v) => v === "on", z.boolean()),
  reminder_days_after: z.string().trim()
    .transform((v) => (v === "" ? [] : v.split(/[،,\s]+/).filter(Boolean).map(Number)))
    .refine((a) => a.length <= 10 && a.every((n) => Number.isInteger(n) && n >= 1 && n <= 365), "أيام ما بعد الاستحقاق: أرقام من 1 إلى 365 مفصولة بفواصل (10 كحد أقصى)")
    .transform((a) => [...new Set(a)].sort((x, y) => x - y)),
});

export async function saveReminders(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = remindersSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(withMessage("/settings", "error", parsed.error.issues[0].message));
  const { error } = await supabase.from("company_settings").update(parsed.data).eq("id", true);
  if (error) redirect(withMessage("/settings", "error", dbError(error)));
  redirect(withMessage("/settings", "ok", "تم حفظ إعدادات التذكير"));
}
