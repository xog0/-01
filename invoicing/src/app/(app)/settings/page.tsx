import { requireAdmin } from "@/lib/auth";
import { Field, Flash, PageHeader } from "@/components/ui";
import { getSettings } from "@/lib/documents";
import { logoDataUrl } from "@/lib/pdf/load";
import { removeLogo, saveCompany, saveReminders, uploadLogo } from "./actions";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const s = await getSettings(supabase);
  const logo = await logoDataUrl(supabase, s.logo_path);
  const placeholderVat = s.vat_number === "300000000000003";

  return (
    <>
      <PageHeader title="الإعدادات" subtitle="بيانات المنشأة تظهر في كل المستندات وفي رمز QR" />
      <Flash ok={sp.ok} error={sp.error} />
      {placeholderVat && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">أدخل الرقم الضريبي الحقيقي للمنشأة — لا يمكن إصدار الفواتير قبل ذلك.</div>}

      <section className="card mb-6 p-6">
        <h2 className="mb-4 font-semibold">الشعار</h2>
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex h-24 w-48 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo ? <img src={logo} alt="الشعار" className="max-h-20 max-w-44 object-contain" /> : <span className="text-sm text-slate-400">لا يوجد شعار</span>}
          </div>
          <form action={uploadLogo} className="flex flex-wrap items-center gap-2">
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="text-sm" />
            <button className="btn-secondary">رفع</button>
          </form>
          {logo && <form action={removeLogo}><button className="btn-ghost text-red-600">حذف الشعار</button></form>}
        </div>
        <p className="mt-2 text-xs text-slate-500">PNG أو JPG أو WEBP بحد أقصى 2 ميجابايت. يُفضّل خلفية شفافة.</p>
      </section>

      <form action={saveCompany} className="space-y-6">
        <section className="card grid gap-4 p-6 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">بيانات المنشأة</h2>
          <Field label="الاسم بالعربية *"><input name="name_ar" required defaultValue={s.name_ar} className="input" /></Field>
          <Field label="الاسم بالإنجليزية *"><input name="name_en" required defaultValue={s.name_en} className="input" dir="ltr" /></Field>
          <Field label="الرقم الضريبي *" hint="15 رقمًا يبدأ وينتهي بـ 3"><input name="vat_number" required pattern="3[0-9]{13}3" defaultValue={placeholderVat ? "" : s.vat_number} className="input num" /></Field>
          <Field label="السجل التجاري"><input name="cr_number" pattern="[0-9]{10}" defaultValue={s.cr_number ?? ""} className="input num" /></Field>
          <Field label="العنوان بالعربية"><input name="address_ar" defaultValue={s.address_ar ?? ""} className="input" /></Field>
          <Field label="العنوان بالإنجليزية"><input name="address_en" defaultValue={s.address_en ?? ""} className="input" dir="ltr" /></Field>
          <Field label="المدينة بالعربية"><input name="city_ar" defaultValue={s.city_ar ?? ""} className="input" /></Field>
          <Field label="المدينة بالإنجليزية"><input name="city_en" defaultValue={s.city_en ?? ""} className="input" dir="ltr" /></Field>
          <Field label="الرمز البريدي"><input name="postal_code" defaultValue={s.postal_code ?? ""} className="input num" /></Field>
          <Field label="الهاتف"><input name="phone" defaultValue={s.phone ?? ""} className="input num" /></Field>
          <Field label="البريد الإلكتروني"><input name="email" type="email" defaultValue={s.email ?? ""} className="input" dir="ltr" /></Field>
          <Field label="الموقع الإلكتروني"><input name="website" defaultValue={s.website ?? ""} className="input" dir="ltr" /></Field>
        </section>

        <section className="card grid gap-4 p-6 md:grid-cols-3">
          <h2 className="font-semibold md:col-span-3">الحساب البنكي</h2>
          <Field label="اسم البنك"><input name="bank_name" defaultValue={s.bank_name ?? ""} className="input" /></Field>
          <Field label="اسم صاحب الحساب"><input name="account_holder" defaultValue={s.account_holder ?? ""} className="input" /></Field>
          <Field label="الآيبان (IBAN)"><input name="iban" defaultValue={s.iban ?? ""} placeholder="SA0000000000000000000000" className="input num" /></Field>
        </section>

        <section className="card grid gap-4 p-6 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">الإعدادات الافتراضية للمستندات</h2>
          <Field label="مدة صلاحية عرض السعر (أيام)"><input name="quote_validity_days" type="number" min={1} max={365} defaultValue={s.quote_validity_days} className="input num" /></Field>
          <Field label="مدة السداد الافتراضية للفاتورة (أيام)"><input name="payment_terms_days" type="number" min={0} max={365} defaultValue={s.payment_terms_days} className="input num" /></Field>
          <Field label="الشروط الافتراضية" className="md:col-span-2"><textarea name="default_terms" rows={4} defaultValue={s.default_terms ?? ""} className="input" /></Field>
          <Field label="الملاحظات الافتراضية" className="md:col-span-2"><textarea name="default_notes" rows={2} defaultValue={s.default_notes ?? ""} className="input" /></Field>
        </section>

        <button className="btn-primary">حفظ الإعدادات</button>
      </form>

      <form action={saveReminders} className="card mt-8 grid gap-4 p-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <h2 className="font-semibold">التذكير التلقائي بالدفع</h2>
          <p className="text-sm text-slate-500">يُرسل بالبريد يوميًا (6:00 صباحًا بتوقيت الرياض) لعملاء الفواتير غير المدفوعة. يمكن إيقافه لعميل معيّن من صفحة العميل.</p>
        </div>
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="reminders_enabled" defaultChecked={s.reminders_enabled} className="h-4 w-4" /> تفعيل التذكيرات</label>
        <Field label="تذكير قبل الاستحقاق بـ (أيام، 0 = بدون)"><input name="reminder_days_before" type="number" min={0} max={60} defaultValue={s.reminder_days_before} className="input num" /></Field>
        <Field label="تذكيرات بعد الاستحقاق (أيام مفصولة بفواصل)"><input name="reminder_days_after" defaultValue={(s.reminder_days_after ?? []).join(", ")} placeholder="3, 7, 14" className="input num" dir="ltr" /></Field>
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="reminder_on_due_date" defaultChecked={s.reminder_on_due_date} className="h-4 w-4" /> تذكير في يوم الاستحقاق نفسه</label>
        <div><button className="btn-primary">حفظ إعدادات التذكير</button></div>
      </form>
    </>
  );
}
