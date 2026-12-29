import { z } from "zod";

const MAX_LINES = 100;
const MAX_QTY = 1_000_000;
const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

const line = z.object({
  productId: z.coerce.number().int().positive({ error: "اختر الصنف" }),
  qty: z.coerce
    .number({ error: "الكمية غير صالحة" })
    .int({ error: "الكمية يجب أن تكون رقماً صحيحاً" })
    .min(1, { error: "الكمية يجب أن تكون 1 على الأقل" })
    .max(MAX_QTY, { error: "الكمية كبيرة جداً" }),
  unitCost: z.coerce.string().trim().regex(MONEY, { error: "تكلفة الوحدة: أدخل مبلغاً صحيحاً" }),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.coerce.number({ error: "اختر المورّد" }).int().positive({ error: "اختر المورّد" }),
  /** The form sends the lines as JSON text. */
  items: z
    .string()
    .transform((text, ctx) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "بنود الأمر غير صالحة" });
        return z.NEVER;
      }
    })
    .pipe(z.array(line).min(1, { error: "أضف صنفاً واحداً على الأقل" }).max(MAX_LINES, { error: "عدد البنود كبير جداً" })),
  note: z.string().trim().max(300, { error: "الملاحظة طويلة جداً" }).optional().transform((v) => v || undefined),
});

export const receivePurchaseOrderSchema = z.object({
  id: z.coerce.number().int().positive(),
  updateCost: z.enum(["on"]).optional().transform((v) => v === "on"),
});

export const purchaseIdSchema = z.object({ id: z.coerce.number().int().positive() });

export const supplierSchema = z.object({
  name: z.string().trim().min(2, { error: "اسم المورّد قصير جداً" }).max(120, { error: "اسم المورّد طويل جداً" }),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s-]*$/, { error: "رقم الهاتف: أرقام و + و - فقط" })
    .optional()
    .transform((v) => v || null),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((v) => v || null)
    .pipe(z.email({ error: "البريد الإلكتروني غير صالح" }).nullable()),
});

export const updateSupplierSchema = supplierSchema.extend({ id: z.coerce.number().int().positive() });

export const purchaseFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(["OPEN", "RECEIVED", "CANCELLED"]).optional().catch(undefined),
});
