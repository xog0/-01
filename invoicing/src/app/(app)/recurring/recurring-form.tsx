"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ItemsTable, TotalsBox, emptyItem } from "@/components/items-table";
import type { DocItem, Product } from "@/lib/types";
import { saveRecurring } from "./actions";

export interface RecurringInitial {
  id?: string; title?: string; customer_id?: string; frequency?: string; start_date: string; end_date?: string | null;
  due_days: number; auto_send?: boolean; notes?: string | null; terms?: string | null; items: DocItem[];
}

export function RecurringForm({ initial, customers, products }: {
  initial: RecurringInitial; customers: { id: string; name_ar: string }[]; products: Product[];
}) {
  const [state, action, pending] = useActionState(saveRecurring, null);
  const [items, setItems] = useState<DocItem[]>(initial.items.length ? initial.items : [emptyItem()]);
  return (
    <form action={action} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <div className="card grid gap-4 p-5 md:grid-cols-3">
        <div className="md:col-span-2"><label className="label">اسم القالب *</label><input name="title" required defaultValue={initial.title} placeholder="مثال: توريد مياه شهري" className="input" /></div>
        <div><label className="label">العميل *</label>
          <select name="customer_id" required defaultValue={initial.customer_id ?? ""} className="input">
            <option value="">— اختر —</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
          </select></div>
        <div><label className="label">التكرار</label>
          <select name="frequency" defaultValue={initial.frequency ?? "monthly"} className="input">
            <option value="monthly">شهرية</option><option value="quarterly">ربع سنوية</option><option value="yearly">سنوية</option>
          </select></div>
        <div><label className="label">تاريخ أول فاتورة</label><input type="date" name="start_date" required defaultValue={initial.start_date} className="input num" /></div>
        <div><label className="label">تاريخ الانتهاء (اختياري)</label><input type="date" name="end_date" defaultValue={initial.end_date ?? ""} className="input num" /></div>
        <div><label className="label">مدة السداد (أيام)</label><input type="number" name="due_days" min={0} max={365} defaultValue={initial.due_days} className="input num" /></div>
        <div className="md:col-span-2">
          <label className="label">عند حلول الموعد</label>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name="auto_send" value="draft" defaultChecked={!initial.auto_send} /> تُنشأ كمسودة للمراجعة</label>
            <label className="flex items-center gap-2"><input type="radio" name="auto_send" value="send" defaultChecked={initial.auto_send} /> تُصدر وتُرسل للعميل بالبريد مباشرة</label>
          </div>
        </div>
      </div>
      <ItemsTable items={items} setItems={setItems} products={products} />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-4 p-5">
          <div><label className="label">الشروط</label><textarea name="terms" rows={3} defaultValue={initial.terms ?? ""} className="input" /></div>
          <div><label className="label">ملاحظات</label><textarea name="notes" rows={2} defaultValue={initial.notes ?? ""} className="input" /></div>
        </div>
        <TotalsBox items={items} />
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ القالب"}</button>
        <Link href="/recurring" className="btn-ghost">إلغاء</Link>
      </div>
    </form>
  );
}
