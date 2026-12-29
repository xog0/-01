import { z } from "zod";

import { toCents } from "@/lib/money";

const MAX_LINES = 100;
const MAX_QTY = 100_000;

const line = z.object({
  productId: z.coerce.number().int().positive({ error: "اختر الصنف" }),
  qty: z.coerce
    .number({ error: "الكمية غير صالحة" })
    .int({ error: "الكمية يجب أن تكون رقماً صحيحاً" })
    .min(1, { error: "الكمية يجب أن تكون 1 على الأقل" })
    .max(MAX_QTY, { error: "الكمية كبيرة جداً" }),
});

export const createInvoiceSchema = z.object({
  customerId: z.coerce.number().int().positive({ error: "اختر العميل" }),
  /** The form sends the lines as JSON text. */
  items: z
    .string()
    .transform((text, ctx) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "بنود الفاتورة غير صالحة" });
        return z.NEVER;
      }
    })
    .pipe(z.array(line).min(1, { error: "أضف صنفاً واحداً على الأقل" }).max(MAX_LINES, { error: "عدد البنود كبير جداً" })),
  discount: z
    .string()
    .trim()
    .transform((v) => v || "0")
    .pipe(z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, { error: "الخصم: أدخل مبلغاً صحيحاً" }))
    .transform(toCents),
  note: z.string().trim().max(300, { error: "الملاحظة طويلة جداً" }).optional().transform((v) => v || undefined),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2, { error: "اسم العميل قصير جداً" }).max(120, { error: "اسم العميل طويل جداً" }),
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

export const updateCustomerSchema = customerSchema.extend({ id: z.coerce.number().int().positive() });

export const invoiceFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
});

export const createReturnSchema = z.object({
  invoiceId: z.coerce.number().int().positive(),
  /** The form sends the lines as JSON text: [{ salesItemId, qty }]. */
  items: z
    .string()
    .transform((text, ctx) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "بنود المرتجع غير صالحة" });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(
          z.object({
            salesItemId: z.coerce.number().int().positive(),
            qty: z.coerce.number().int({ error: "الكمية يجب أن تكون رقماً صحيحاً" }).min(0).max(100_000),
          }),
        )
        .max(100),
    ),
  reason: z.string().trim().min(3, { error: "اكتب سبب الإرجاع" }).max(200, { error: "السبب طويل جداً" }),
  restock: z.enum(["on"]).optional().transform((v) => v === "on"),
});

export const returnFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
});
