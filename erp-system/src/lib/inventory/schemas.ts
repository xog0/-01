import { z } from "zod";

const MAX_QTY = 1_000_000;

/** A money amount as text with up to 2 decimals, e.g. "12.50". */
const money = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, { error: "أدخل مبلغاً صحيحاً (حتى منزلتين عشريتين)" });

const quantity = (message: string) =>
  z.coerce.number({ error: message }).int({ error: message }).min(0, { error: message }).max(MAX_QTY, { error: message });

const productFields = {
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9-_]{0,31}$/, { error: "الكود: حروف إنجليزية وأرقام و - فقط (حتى 32 حرفاً)" }),
  name: z.string().trim().min(2, { error: "اسم الصنف قصير جداً" }).max(120, { error: "اسم الصنف طويل جداً" }),
  categoryId: z.coerce.number().int().positive({ error: "اختر التصنيف" }),
  costPrice: money,
  sellPrice: money,
  reorderLevel: quantity("حد الطلب يجب أن يكون رقماً صحيحاً موجباً"),
};

export const createProductSchema = z.object({
  ...productFields,
  initialStock: quantity("الرصيد الافتتاحي يجب أن يكون رقماً صحيحاً موجباً"),
});

export const updateProductSchema = z.object({
  ...productFields,
  id: z.coerce.number().int().positive(),
  isActive: z.enum(["on"]).optional().transform((v) => v === "on"),
});

export const adjustStockSchema = z.object({
  productId: z.coerce.number().int().positive(),
  countedQty: quantity("الكمية الفعلية يجب أن تكون رقماً صحيحاً موجباً"),
  reason: z.string().trim().min(3, { error: "اكتب سبب التعديل" }).max(200, { error: "السبب طويل جداً" }),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, { error: "اسم التصنيف قصير جداً" }).max(60, { error: "اسم التصنيف طويل جداً" }),
});

export const productFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.coerce.number().int().positive().optional().catch(undefined),
  low: z.enum(["1"]).optional().catch(undefined),
});
