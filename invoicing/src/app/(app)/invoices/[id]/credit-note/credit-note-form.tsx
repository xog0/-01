"use client";
import { useActionState, useMemo, useState } from "react";
import { calcTotals } from "@/lib/calc";
import { money, qty } from "@/lib/format";
import { unitLabel } from "@/lib/labels";
import { createCreditNote } from "../../actions";

export interface CreditableItem {
  invoice_item_id: string; description_ar: string; unit: string; quantity: number; credited_quantity: number;
  remaining_quantity: number; unit_price: number; discount_percent: number; vat_rate: number;
}

export function CreditNoteForm({ invoiceId, items }: { invoiceId: string; items: CreditableItem[] }) {
  const [state, action, pending] = useActionState(createCreditNote, null);
  const [mode, setMode] = useState<"full" | "partial">("full");
  const [qtys, setQtys] = useState<Record<string, number>>({});
  const totals = useMemo(() => calcTotals(items.map((i) => ({
    ...i, quantity: mode === "full" ? Number(i.remaining_quantity) : qtys[i.invoice_item_id] ?? 0,
  }))), [items, mode, qtys]);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <input type="hidden" name="mode" value={mode} />
      <div className="card space-y-4 p-5">
        <div className="flex gap-2">
          {(["full", "partial"] as const).map((m) => (
            <button type="button" key={m} onClick={() => setMode(m)}
              className={`rounded-lg border px-4 py-2 text-sm ${mode === m ? "border-brand-500 bg-brand-50 font-semibold text-brand-700" : "border-slate-300"}`}>
              {m === "full" ? "إلغاء كامل المتبقي" : "مرتجع جزئي"}
            </button>
          ))}
        </div>
        <div><label className="label">السبب *</label><input name="reason" required minLength={3} className="input" placeholder="مثال: إرجاع بضاعة تالفة / إلغاء الطلب" /></div>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>البند</th><th>المُفوتر</th><th>المُرتجع سابقًا</th><th>المتبقي</th><th className="w-32">الكمية المرتجعة</th><th className="text-end">السعر</th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.invoice_item_id}>
                <td>{i.description_ar}</td>
                <td className="num">{qty(i.quantity)} {unitLabel(i.unit)}</td>
                <td className="num">{qty(i.credited_quantity)}</td>
                <td className="num">{qty(i.remaining_quantity)}</td>
                <td>
                  {mode === "full" ? <span className="num">{qty(i.remaining_quantity)}</span> : (
                    <input type="number" name={`qty_${i.invoice_item_id}`} min={0} max={Number(i.remaining_quantity)} step="0.001"
                      disabled={Number(i.remaining_quantity) <= 0} defaultValue={0} className="input num"
                      onChange={(e) => setQtys((p) => ({ ...p, [i.invoice_item_id]: Math.min(Number(e.target.value), Number(i.remaining_quantity)) }))} />
                  )}
                </td>
                <td className="num text-end">{money(i.unit_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="text-sm">الضريبة: <span className="num font-semibold">{money(totals.vat_total)}</span> · إجمالي الإشعار: <span className="num text-lg font-bold">{money(totals.total)}</span> ر.س</div>
        <button className="btn-danger" disabled={pending || totals.total <= 0}
          onClick={(e) => { if (!confirm("إصدار الإشعار الدائن؟ لا يمكن التراجع عنه.")) e.preventDefault(); }}>
          {pending ? "جارٍ الإصدار…" : "إصدار الإشعار الدائن"}
        </button>
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
