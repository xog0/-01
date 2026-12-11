"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { dbError, withMessage } from "@/lib/errors";
import { UNITS } from "@/lib/labels";

const opt = z.string().trim().transform((v) => (v === "" ? null : v)).nullable().optional();
const schema = z.object({
  sku: opt,
  name_ar: z.string().trim().min(1, "الاسم بالعربية مطلوب"),
  name_en: opt,
  unit_price: z.coerce.number().min(0, "السعر لا يكون سالبًا"),
  unit: z.string().refine((u) => u in UNITS, "وحدة غير معروفة"),
  is_taxable: z.preprocess((v) => v === "on", z.boolean()),
  is_active: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveProduct(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = formData.get("id")?.toString() || null;
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(withMessage("/products", "error", parsed.error.issues.map((i) => i.message).join("، ")));
  const { error } = id
    ? await supabase.from("products").update(parsed.data).eq("id", id)
    : await supabase.from("products").insert(parsed.data);
  if (error) redirect(withMessage("/products", "error", dbError(error)));
  revalidatePath("/products");
  redirect(withMessage("/products", "ok", "تم حفظ المنتج"));
}
