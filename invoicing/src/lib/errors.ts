// تحويل أخطاء قاعدة البيانات إلى رسائل عربية مفهومة دون كشف تفاصيل داخلية
interface PgError { code?: string; message?: string; details?: string | null }

const CONSTRAINTS: Record<string, string> = {
  customers_company_ids: "الرقم الضريبي والسجل التجاري إلزاميان للشركات",
  customers_vat_format: "الرقم الضريبي يجب أن يتكون من 15 رقمًا ويبدأ وينتهي بالرقم 3",
  customers_cr_format: "السجل التجاري يجب أن يتكون من 10 أرقام",
  customers_email_format: "صيغة البريد الإلكتروني غير صحيحة",
  quotes_validity: "تاريخ انتهاء الصلاحية يجب أن يكون بعد تاريخ العرض",
  invoices_due: "تاريخ الاستحقاق يجب أن يكون بعد تاريخ الفاتورة",
  company_settings_vat_number_check: "الرقم الضريبي للمنشأة غير صحيح (15 رقمًا يبدأ وينتهي بـ 3)",
  company_settings_iban_check: "رقم الآيبان يجب أن يكون بصيغة SA متبوعًا بـ 22 رقمًا",
  company_settings_cr_number_check: "السجل التجاري يجب أن يتكون من 10 أرقام",
  products_sku_key: "رمز المنتج مستخدم مسبقًا",
};

export function dbError(err: PgError | null | undefined): string {
  if (!err) return "حدث خطأ غير متوقع";
  const msg = err.message ?? "";
  for (const [name, text] of Object.entries(CONSTRAINTS)) {
    if (msg.includes(name)) return text;
  }
  switch (err.code) {
    case "P0001":
    case "P0002":
      return msg; // رسائل عربية مصدرها دوال قاعدة البيانات
    case "23505":
      return "القيمة مستخدمة مسبقًا";
    case "23503":
      return "لا يمكن الحذف لارتباطه بمستندات أخرى";
    case "23514":
      return "بعض القيم غير صالحة";
    case "42501":
      return "ليست لديك صلاحية لتنفيذ هذا الإجراء";
    case "22P02":
      return "قيمة غير صالحة";
  }
  if (/row-level security/i.test(msg)) return "ليست لديك صلاحية لتنفيذ هذا الإجراء";
  console.error("[db]", err);
  return "تعذّر تنفيذ العملية";
}

/** يبني رابط إعادة توجيه مع رسالة */
export function withMessage(path: string, kind: "error" | "ok", message: string) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${kind}=${encodeURIComponent(message)}`;
}
