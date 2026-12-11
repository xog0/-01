"use client";
import { useActionState, useState } from "react";
import { saveCustomer, type FormState } from "./actions";
import type { Customer } from "@/lib/types";

export function CustomerForm({ customer, returnTo }: { customer?: Customer; returnTo?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomer, null);
  const [type, setType] = useState(customer?.type ?? "company");
  const isCompany = type === "company";
  return (
    <form action={action} className="card space-y-5 p-6">
      {customer && <input type="hidden" name="id" value={customer.id} />}
      {returnTo && <input type="hidden" name="return_to" value={returnTo} />}
      <div className="flex gap-2">
        {(["company", "individual"] as const).map((t) => (
          <label key={t} className={`cursor-pointer rounded-lg border px-4 py-2 text-sm ${type === t ? "border-brand-500 bg-brand-50 font-semibold text-brand-700" : "border-slate-300"}`}>
            <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
            {t === "company" ? "شركة (B2B)" : "فرد (B2C)"}
          </label>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="label">الاسم بالعربية *</label><input name="name_ar" required defaultValue={customer?.name_ar} className="input" /></div>
        <div><label className="label">الاسم بالإنجليزية</label><input name="name_en" defaultValue={customer?.name_en ?? ""} className="input" dir="ltr" /></div>
        <div>
          <label className="label">الرقم الضريبي {isCompany && "*"}</label>
          <input name="vat_number" required={isCompany} pattern="3[0-9]{13}3" maxLength={15} inputMode="numeric"
            defaultValue={customer?.vat_number ?? ""} className="input num" placeholder="3XXXXXXXXXXXXX3" />
        </div>
        <div>
          <label className="label">السجل التجاري {isCompany && "*"}</label>
          <input name="cr_number" required={isCompany} pattern="[0-9]{10}" maxLength={10} inputMode="numeric"
            defaultValue={customer?.cr_number ?? ""} className="input num" />
        </div>
        <div><label className="label">الجوال</label><input name="phone" type="tel" defaultValue={customer?.phone ?? ""} className="input num" placeholder="9665XXXXXXXX" /></div>
        <div><label className="label">البريد الإلكتروني</label><input name="email" type="email" defaultValue={customer?.email ?? ""} className="input" dir="ltr" /></div>
        <div><label className="label">العنوان بالعربية</label><input name="address_ar" defaultValue={customer?.address_ar ?? ""} className="input" /></div>
        <div><label className="label">العنوان بالإنجليزية</label><input name="address_en" defaultValue={customer?.address_en ?? ""} className="input" dir="ltr" /></div>
        <div><label className="label">المدينة</label><input name="city" defaultValue={customer?.city ?? ""} className="input" /></div>
        <div><label className="label">الرمز البريدي</label><input name="postal_code" defaultValue={customer?.postal_code ?? ""} className="input num" /></div>
      </div>
      <div><label className="label">ملاحظات</label><textarea name="notes" rows={2} defaultValue={customer?.notes ?? ""} className="input" /></div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="reminders_enabled" defaultChecked={customer?.reminders_enabled ?? true} className="h-4 w-4" />
        إرسال تذكيرات الدفع التلقائية لهذا العميل
      </label>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ"}</button>
      </div>
    </form>
  );
}
