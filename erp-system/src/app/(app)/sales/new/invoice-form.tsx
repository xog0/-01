"use client";

import { useActionState, useId, useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { formatCurrency, formatMoney } from "@/lib/inventory/format";
import { fromCents, toCents } from "@/lib/money";
import { calculateInvoice, mergeLines } from "@/lib/sales/calc";
import { submitWithoutReset } from "@/lib/use-controlled-form";
import { createInvoiceAction, type InvoiceActionState } from "../actions";

type Product = { id: number; sku: string; name: string; sellPrice: string; stock: number };
type Customer = { id: number; name: string };
type Row = { key: number; productId: string; qty: string };

const isQty = (v: string) => /^\d+$/.test(v) && Number(v) >= 1;
const isMoney = (v: string) => /^\d{1,10}(\.\d{1,2})?$/.test(v.trim());

export function InvoiceForm({ customers, products }: { customers: Customer[]; products: Product[] }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(createInvoiceAction, {} as InvoiceActionState);
  const [customerId, setCustomerId] = useState("");
  const [rows, setRows] = useState<Row[]>([{ key: 1, productId: "", qty: "1" }]);
  const [discount, setDiscount] = useState("");
  const [note, setNote] = useState("");

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Only complete rows count; this is a preview — the server recalculates everything.
  const validLines = rows
    .filter((r) => r.productId && isQty(r.qty))
    .map((r) => ({ productId: Number(r.productId), qty: Number(r.qty) }));
  const merged = mergeLines(validLines);
  const discountCents = discount.trim() === "" ? 0 : isMoney(discount) ? toCents(discount) : NaN;
  const totals = calculateInvoice(
    merged,
    new Map(products.map((p) => [p.id, p.sellPrice])),
    Number.isNaN(discountCents) ? 0 : discountCents,
  );
  const shortages = merged.filter((l) => l.qty > (productById.get(l.productId)?.stock ?? 0));
  const requestedOf = (productId: number) => merged.find((l) => l.productId === productId)?.qty ?? 0;

  // A row with a product but an invalid quantity blocks saving; empty rows are ignored.
  const hasIncompleteRow = rows.some((r) => r.productId && !isQty(r.qty));

  const canSubmit =
    customerId !== "" &&
    merged.length > 0 &&
    !hasIncompleteRow &&
    shortages.length === 0 &&
    !Number.isNaN(discountCents) &&
    !totals.discountTooLarge;

  const updateRow = (key: number, patch: Partial<Row>) =>
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () =>
    setRows((current) => [...current, { key: Math.max(0, ...current.map((r) => r.key)) + 1, productId: "", qty: "1" }]);
  const removeRow = (key: number) => setRows((current) => current.filter((r) => r.key !== key));

  return (
    <form onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <input type="hidden" name="items" value={JSON.stringify(validLines)} />

      <div className="flex max-w-sm flex-col gap-2">
        <Label htmlFor={`${uid}-customer`}>العميل</Label>
        <NativeSelect
          id={`${uid}-customer`}
          name="customerId"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          required
        >
          <option value="" disabled>
            اختر العميل
          </option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 text-start font-medium">الصنف</th>
              <th className="w-28 py-2 text-start font-medium">الكمية</th>
              <th className="w-28 py-2 text-start font-medium">السعر</th>
              <th className="w-32 py-2 text-start font-medium">الإجمالي</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const product = row.productId ? productById.get(Number(row.productId)) : undefined;
              const short = product && requestedOf(product.id) > product.stock;
              const lineCents = product && isQty(row.qty) ? toCents(product.sellPrice) * Number(row.qty) : null;
              return (
                <tr key={row.key} className="border-b align-top last:border-0">
                  <td className="py-2 pe-2">
                    <NativeSelect
                      aria-label={`الصنف ${index + 1}`}
                      value={row.productId}
                      onChange={(e) => updateRow(row.key, { productId: e.target.value })}
                    >
                      <option value="">اختر الصنف</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.stock === 0}>
                          {p.name} — {p.sku} (متاح {p.stock})
                        </option>
                      ))}
                    </NativeSelect>
                    {short && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                        <AlertTriangle className="size-3" aria-hidden />
                        المتاح {product.stock} فقط
                      </p>
                    )}
                  </td>
                  <td className="py-2 pe-2">
                    <Input
                      aria-label={`الكمية ${index + 1}`}
                      type="number"
                      min={1}
                      step={1}
                      value={row.qty}
                      onChange={(e) => updateRow(row.key, { qty: e.target.value })}
                      aria-invalid={Boolean(short) || (row.qty !== "" && !isQty(row.qty))}
                    />
                  </td>
                  <td className="py-2 pe-2 leading-9">{product ? formatMoney(product.sellPrice) : "—"}</td>
                  <td className="py-2 pe-2 leading-9 font-medium">{lineCents === null ? "—" : formatMoney(fromCents(lineCents))}</td>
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

        <dl className="flex flex-col gap-2 rounded-lg border p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">المجموع</dt>
            <dd>{formatMoney(fromCents(totals.subtotalCents))}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt>
              <Label htmlFor={`${uid}-discount`} className="font-normal text-muted-foreground">
                الخصم
              </Label>
            </dt>
            <dd>
              <Input
                id={`${uid}-discount`}
                name="discount"
                inputMode="decimal"
                dir="ltr"
                placeholder="0.00"
                className="h-8 w-28"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                aria-invalid={Number.isNaN(discountCents) || totals.discountTooLarge}
              />
            </dd>
          </div>
          {totals.discountTooLarge && <p className="text-xs text-destructive">الخصم أكبر من المجموع</p>}
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>الإجمالي</dt>
            <dd>{formatCurrency(fromCents(Math.max(0, totals.totalCents)))}</dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending ? "جارٍ الحفظ…" : "حفظ الفاتورة"}
        </Button>
        <FormMessage state={state} />
        {shortages.length > 0 && <p className="text-sm text-destructive">بعض الكميات أكبر من الرصيد المتاح.</p>}
      </div>
    </form>
  );
}
