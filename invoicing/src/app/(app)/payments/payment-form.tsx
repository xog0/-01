"use client";
import { useActionState } from "react";
import { recordPayment } from "./actions";

export function PaymentForm({ invoiceId, balance, today }: { invoiceId: string; balance: number; today: string }) {
  const [state, action, pending] = useActionState(recordPayment, null);
  return (
    <form action={action} className="grid gap-3 border-t bg-slate-50 p-4 md:grid-cols-6">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <div><label className="label">المبلغ (ر.س)</label>
        <input name="amount" type="number" step="0.01" min="0.01" max={balance} defaultValue={balance.toFixed(2)} required className="input num" /></div>
      <div><label className="label">الطريقة</label>
        <select name="method" className="input"><option value="bank_transfer">تحويل بنكي</option><option value="mada">مدى</option><option value="cash">نقدًا</option></select></div>
      <div><label className="label">التاريخ</label><input name="paid_on" type="date" max={today} defaultValue={today} required className="input num" /></div>
      <div><label className="label">المرجع</label><input name="reference" placeholder="رقم الحوالة / الإيصال" className="input" /></div>
      <div><label className="label">ملاحظات</label><input name="notes" className="input" /></div>
      <div className="flex items-end"><button className="btn-primary w-full" disabled={pending}>{pending ? "…" : "تسجيل الدفعة"}</button></div>
      {state?.error && <p className="text-sm text-red-600 md:col-span-6">{state.error}</p>}
    </form>
  );
}
