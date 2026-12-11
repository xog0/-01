"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import type { DocItem, Product } from "@/lib/types";
import { ItemsTable, TotalsBox, emptyItem } from "./items-table";

interface CustomerOption { id: string; name_ar: string; type: "company" | "individual" }

export interface DocumentEditorProps {
  kind: "quote" | "invoice";
  action: (prev: { error?: string } | null, fd: FormData) => Promise<{ error?: string } | null>;
  customers: CustomerOption[];
  products: Product[];
  initial: {
    id?: string;
    customer_id?: string;
    issue_date: string;
    end_date: string; // valid_until أو due_date
    notes?: string | null;
    terms?: string | null;
    items: DocItem[];
  };
}


export function DocumentEditor({ kind, action, customers, products, initial }: DocumentEditorProps) {
  const [state, formAction, pending] = useActionState(action, null);
  const [items, setItems] = useState<DocItem[]>(initial.items.length ? initial.items : [emptyItem()]);
  const [customerId, setCustomerId] = useState(initial.customer_id ?? "");
  const customer = customers.find((c) => c.id === customerId);


  return (
    <form action={formAction} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      <div className="card grid gap-4 p-5 md:grid-cols-4">
        <div className="md:col-span-2">
          <label className="label">العميل *</label>
          <select name="customer_id" required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input">
            <option value="">— اختر العميل —</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name_ar}{c.type === "company" ? " (شركة)" : ""}</option>)}
          </select>
          <div className="mt-1 flex justify-between text-xs text-slate-500">
            {kind === "invoice" && customer ? (
              <span>النوع: {customer.type === "company" ? "فاتورة ضريبية" : "فاتورة ضريبية مبسطة"}</span>
            ) : <span />}
            <Link href={`/customers/new?return_to=${encodeURIComponent(`/${kind}s/new`)}`} className="text-brand-700 hover:underline">+ عميل جديد</Link>
          </div>
        </div>
        <div>
          <label className="label">{kind === "quote" ? "تاريخ العرض" : "تاريخ الفاتورة"}</label>
          <input type="date" name="issue_date" defaultValue={initial.issue_date} required className="input num" />
          {kind === "invoice" && <p className="mt-1 text-xs text-slate-500">يُضبط تلقائيًا ليوم الإصدار</p>}
        </div>
        <div>
          <label className="label">{kind === "quote" ? "صالح حتى" : "تاريخ الاستحقاق"}</label>
          <input type="date" name={kind === "quote" ? "valid_until" : "due_date"} defaultValue={initial.end_date} required className="input num" />
        </div>
      </div>

      <ItemsTable items={items} setItems={setItems} products={products} />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-4 p-5">
          <div><label className="label">الشروط والأحكام</label><textarea name="terms" rows={4} defaultValue={initial.terms ?? ""} className="input" /></div>
          <div><label className="label">ملاحظات</label><textarea name="notes" rows={2} defaultValue={initial.notes ?? ""} className="input" /></div>
        </div>
        <TotalsBox items={items} />
      </div>

      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ كمسودة"}</button>
        <Link href={initial.id ? `/${kind}s/${initial.id}` : `/${kind}s`} className="btn-ghost">إلغاء</Link>
      </div>
    </form>
  );
}
