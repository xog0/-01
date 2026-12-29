"use client";

import { useActionState, useId, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { formatCurrency, formatMoney } from "@/lib/inventory/format";
import { fromCents } from "@/lib/money";
import { calculatePurchase, findDuplicateProduct } from "@/lib/purchases/calc";
import { submitWithoutReset } from "@/lib/use-controlled-form";
import { createPurchaseOrderAction, type PurchaseActionState } from "../actions";

type Product = { id: number; sku: string; name: string; costPrice: string; stock: number };
type Supplier = { id: number; name: string };
type Row = { key: number; productId: string; qty: string; unitCost: string };

const isQty = (v: string) => /^\d+$/.test(v) && Number(v) >= 1;
const isMoney = (v: string) => /^\d{1,10}(\.\d{1,2})?$/.test(v.trim());
const emptyRow = (key: number): Row => ({ key, productId: "", qty: "1", unitCost: "" });

export function PurchaseOrderForm({ suppliers, products }: { suppliers: Supplier[]; products: Product[] }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(createPurchaseOrderAction, {} as PurchaseActionState);
  const [supplierId, setSupplierId] = useState("");
  const [rows, setRows] = useState<Row[]>([emptyRow(1)]);
  const [note, setNote] = useState("");

  const productById = new Map(products.map((p) => [p.id, p]));
  const filledRows = rows.filter((r) => r.productId);
  const validLines = filledRows
    .filter((r) => isQty(r.qty) && isMoney(r.unitCost))
    .map((r) => ({ productId: Number(r.productId), qty: Number(r.qty), unitCost: r.unitCost.trim() }));
  const totals = calculatePurchase(validLines);
  const duplicateId = findDuplicateProduct(filledRows.map((r) => ({ productId: Number(r.productId) })));

  const canSubmit =
    supplierId !== "" && validLines.length > 0 && validLines.length === filledRows.length && duplicateId === null;

  const updateRow = (key: number, patch: Partial<Row>) =>
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const chooseProduct = (key: number, productId: string) => {
    // Pre-fill the cost with the product's current cost; the user can change it.
    const cost = productById.get(Number(productId))?.costPrice ?? "";
    updateRow(key, { productId, unitCost: cost });
  };
  const addRow = () => setRows((current) => [...current, emptyRow(Math.max(0, ...current.map((r) => r.key)) + 1)]);
  const removeRow = (key: number) => setRows((current) => current.filter((r) => r.key !== key));

  return (
    <form onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <input type="hidden" name="items" value={JSON.stringify(validLines)} />

      <div className="flex max-w-sm flex-col gap-2">
        <Label htmlFor={`${uid}-supplier`}>المورّد</Label>
        <NativeSelect
          id={`${uid}-supplier`}
          name="supplierId"
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          required
        >
          <option value="" disabled>
            اختر المورّد
          </option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 text-start font-medium">الصنف</th>
              <th className="w-28 py-2 text-start font-medium">الكمية</th>
              <th className="w-32 py-2 text-start font-medium">تكلفة الوحدة</th>
              <th className="w-32 py-2 text-start font-medium">الإجمالي</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const product = row.productId ? productById.get(Number(row.productId)) : undefined;
              const lineOk = product && isQty(row.qty) && isMoney(row.unitCost);
              const line = lineOk ? calculatePurchase([{ productId: product.id, qty: Number(row.qty), unitCost: row.unitCost }]) : null;
              const isDuplicate = product && product.id === duplicateId;
              return (
                <tr key={row.key} className="border-b align-top last:border-0">
                  <td className="py-2 pe-2">
                    <NativeSelect
                      aria-label={`الصنف ${index + 1}`}
                      value={row.productId}
                      onChange={(e) => chooseProduct(row.key, e.target.value)}
                    >
                      <option value="">اختر الصنف</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.sku} (الرصيد {p.stock})
                        </option>
                      ))}
                    </NativeSelect>
                    {isDuplicate && <p className="mt-1 text-xs text-destructive">الصنف مكرر، اجمعه في بند واحد</p>}
                  </td>
                  <td className="py-2 pe-2">
                    <Input
                      aria-label={`الكمية ${index + 1}`}
                      type="number"
                      min={1}
                      step={1}
                      value={row.qty}
                      onChange={(e) => updateRow(row.key, { qty: e.target.value })}
                      aria-invalid={row.qty !== "" && !isQty(row.qty)}
                    />
                  </td>
                  <td className="py-2 pe-2">
                    <Input
                      aria-label={`تكلفة الوحدة ${index + 1}`}
                      inputMode="decimal"
                      dir="ltr"
                      placeholder="0.00"
                      value={row.unitCost}
                      onChange={(e) => updateRow(row.key, { unitCost: e.target.value })}
                      aria-invalid={row.unitCost !== "" && !isMoney(row.unitCost)}
                    />
                  </td>
                  <td className="py-2 pe-2 leading-9 font-medium">
                    {line ? formatMoney(fromCents(line.totalCents)) : "—"}
                  </td>
                  <td className="py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`حذف البند ${index + 1}`}
                      onClick={() => removeRow(row.key)}
                      disabled={rows.length === 1}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addRow}>
          <Plus aria-hidden />
          إضافة بند
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-note`}>ملاحظة (اختياري)</Label>
          <Input id={`${uid}-note`} name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </div>
        <div className="flex items-center justify-between rounded-lg border p-4 text-base font-bold">
          <span>إجمالي الأمر</span>
          <span>{formatCurrency(fromCents(totals.totalCents))}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending ? "جارٍ الحفظ…" : "حفظ أمر الشراء"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
