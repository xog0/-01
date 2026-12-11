import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { UNITS } from "@/lib/labels";
import type { CompanySettings, Product } from "@/lib/types";

const itemSchema = z.object({
  product_id: z.string().uuid().nullable().optional().or(z.literal("")),
  description_ar: z.string().trim().min(1, "وصف البند بالعربية مطلوب").max(500),
  description_en: z.string().trim().max(500).nullable().optional(),
  unit: z.string().refine((u) => u in UNITS, "وحدة غير معروفة"),
  quantity: z.coerce.number().positive("الكمية يجب أن تكون أكبر من صفر").max(1e9),
  unit_price: z.coerce.number().min(0, "السعر لا يكون سالبًا").max(1e10),
  discount_percent: z.coerce.number().min(0).max(100, "الخصم بين 0 و100%"),
  vat_rate: z.coerce.number().refine((v) => v === 0 || v === 15, "نسبة الضريبة 15% أو 0%"),
});

export const itemsSchema = z.array(itemSchema).min(1, "أضف بندًا واحدًا على الأقل").max(200);

export function parseItems(raw: FormDataEntryValue | null) {
  let json: unknown;
  try {
    json = JSON.parse(String(raw ?? "[]"));
  } catch {
    return { error: "بيانات البنود غير صالحة" } as const;
  }
  const parsed = itemsSchema.safeParse(json);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "بنود غير صالحة" } as const;
  return { items: parsed.data.map((i) => ({ ...i, product_id: i.product_id || null })) } as const;
}

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاريخ غير صالح");

export async function getSettings(supabase: SupabaseClient) {
  const { data } = await supabase.from("company_settings").select("*").single<CompanySettings>();
  return data!;
}

export async function loadEditorData(supabase: SupabaseClient) {
  const [{ data: customers }, { data: products }] = await Promise.all([
    supabase.from("customers").select("id,name_ar,type").order("name_ar"),
    supabase.from("products").select("*").order("name_ar").returns<Product[]>(),
  ]);
  return { customers: customers ?? [], products: products ?? [] };
}
