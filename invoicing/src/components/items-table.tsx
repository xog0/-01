"use client";
import { useMemo } from "react";
import { calcLine, calcTotals } from "@/lib/calc";
import { money } from "@/lib/format";
import { UNITS } from "@/lib/labels";
import type { DocItem, Product } from "@/lib/types";

export const emptyItem = (): DocItem => ({
  product_id: null, description_ar: "", description_en: "", unit: "piece",
  quantity: 1, unit_price: 0, discount_percent: 0, vat_rate: 15,
});

export function ItemsTable({ items, setItems, products }: {
  items: DocItem[]; setItems: React.Dispatch<React.SetStateAction<DocItem[]>>; products: Product[];
}) {
  const update = (i: number, patch: Partial<DocItem>) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const pickProduct = (i: number, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return update(i, { product_id: null });
    update(i, {
      product_id: p.id, description_ar: p.name_ar, description_en: p.name_en ?? "",
      unit: p.unit, unit_price: Number(p.unit_price), vat_rate: p.is_taxable ? 15 : 0,
    });
  };

  return (
      <div className="card overflow-x-auto">
        <table className="table min-w-[900px]">
          <thead>
            <tr>
              <th className="w-8">#</th><th className="w-48">المنتج</th><th>الوصف (عربي / إنجليزي)</th>
              <th className="w-24">الكمية</th><th className="w-28">الوحدة</th><th className="w-28">السعر</th>
              <th className="w-20">خصم %</th><th className="w-20">الضريبة</th><th className="w-28 text-end">الإجمالي</th><th className="w-8"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => {
              const line = calcLine(it);
              return (
                <tr key={i} className="align-top">
                  <td className="pt-4 text-slate-400">{i + 1}</td>
                  <td>
                    <select value={it.product_id ?? ""} onChange={(e) => pickProduct(i, e.target.value)} className="input">
                      <option value="">— بند حر —</option>
                      {products.filter((p) => p.is_active || p.id === it.product_id).map((p) => <option key={p.id} value={p.id}>{p.name_ar}</option>)}
                    </select>
                  </td>
                  <td className="space-y-1">
                    <input value={it.description_ar} onChange={(e) => update(i, { description_ar: e.target.value })} required placeholder="الوصف بالعربية" className="input" />
                    <input value={it.description_en ?? ""} onChange={(e) => update(i, { description_en: e.target.value })} placeholder="English description" className="input" dir="ltr" />
                  </td>
                  <td><input type="number" min="0.001" step="0.001" value={it.quantity} onChange={(e) => update(i, { quantity: Number(e.target.value) })} required className="input num" /></td>
                  <td>
                    <select value={it.unit} onChange={(e) => update(i, { unit: e.target.value })} className="input">
                      {Object.entries(UNITS).map(([k, v]) => <option key={k} value={k}>{v.ar}</option>)}
                    </select>
                  </td>
                  <td><input type="number" min="0" step="0.01" value={it.unit_price} onChange={(e) => update(i, { unit_price: Number(e.target.value) })} required className="input num" /></td>
                  <td><input type="number" min="0" max="100" step="0.01" value={it.discount_percent} onChange={(e) => update(i, { discount_percent: Number(e.target.value) })} className="input num" /></td>
                  <td>
                    <select value={it.vat_rate} onChange={(e) => update(i, { vat_rate: Number(e.target.value) })} className="input">
                      <option value={15}>15%</option><option value={0}>0%</option>
                    </select>
                  </td>
                  <td className="pt-4 text-end font-medium"><span className="num">{money(line.line_total)}</span></td>
                  <td className="pt-3">
                    <button type="button" onClick={() => setItems((p) => p.filter((_, idx) => idx !== i))} disabled={items.length === 1}
                      className="btn-ghost btn-sm text-red-600" aria-label="حذف البند">✕</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t p-3">
          <button type="button" onClick={() => setItems((p) => [...p, emptyItem()])} className="btn-secondary btn-sm">+ إضافة بند</button>
        </div>
      </div>
  );
}

export function TotalsBox({ items }: { items: DocItem[] }) {
  const totals = useMemo(() => calcTotals(items), [items]);
  return (
    <div className="card p-5">
      <dl className="space-y-2 text-sm">
        <Row label="المجموع قبل الخصم" value={totals.subtotal} />
        {totals.discount_total > 0 && <Row label="الخصم" value={-totals.discount_total} />}
        <Row label="المبلغ الخاضع للضريبة" value={totals.taxable_amount} />
        <Row label="ضريبة القيمة المضافة (15%)" value={totals.vat_total} />
        <div className="flex justify-between border-t pt-3 text-lg font-bold">
          <dt>الإجمالي شامل الضريبة</dt><dd><span className="num">{money(totals.total)}</span> ر.س</dd>
        </div>
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between"><dt className="text-slate-600">{label}</dt><dd className="num">{money(value)}</dd></div>;
}
