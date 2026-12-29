"use client";

import { useActionState, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatMoney } from "@/lib/inventory/format";
import { fromCents, toCents } from "@/lib/money";
import { calculateRefund } from "@/lib/sales/returns-calc";
import { submitWithoutReset } from "@/lib/use-controlled-form";
import { createReturnAction, type InvoiceActionState } from "../../actions";

type Line = { id: number; name: string; sku: string; qty: number; returnedQty: number; unitPrice: string };

export function ReturnForm({
  invoiceId,
  lines,
  subtotal,
  total,
  previouslyRefunded,
}: {
  invoiceId: number;
  lines: Line[];
  subtotal: string;
  total: string;
  previouslyRefunded: string;
}) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(createReturnAction, {} as InvoiceActionState);
  const [qty, setQty] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("");
  const [restock, setRestock] = useState(true);

  const parsed = lines.map((l) => {
    const remaining = l.qty - l.returnedQty;
    const raw = qty[l.id] ?? "";
    const n = /^\d+$/.test(raw) ? Number(raw) : raw === "" ? 0 : NaN;
    return { ...l, remaining, n, invalid: Number.isNaN(n) || n > remaining };
  });
  const chosen = parsed.filter((l) => !l.invalid && l.n > 0);
  const completesInvoice = parsed.every((l) => !l.invalid && l.n === l.remaining);
  const refund = calculateRefund(
    chosen.map((l) => ({ salesItemId: l.id, qty: l.n, unitPriceCents: toCents(l.unitPrice) })),
    { subtotalCents: toCents(subtotal), totalCents: toCents(total) },
    { completesInvoice, previouslyRefundedCents: toCents(previouslyRefunded) },
  );
  const canSubmit = chosen.length > 0 && !parsed.some((l) => l.invalid) && reason.trim().length >= 3;

  const items = chosen.map((l) => ({ salesItemId: l.id, qty: l.n }));

  return (
    <form onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 text-start font-medium">الصنف</th>
              <th className="py-2 text-start font-medium">المباع</th>
              <th className="py-2 text-start font-medium">أُرجع سابقاً</th>
              <th className="py-2 text-start font-medium">سعر الوحدة</th>
              <th className="w-32 py-2 text-start font-medium">الكمية المرتجعة</th>
            </tr>
          </thead>
          <tbody>
            {parsed.map((l) => (
              <tr key={l.id} className="border-b align-top last:border-0">
                <td className="py-2">
                  {l.name}
                  <span className="ms-2 font-mono text-xs text-muted-foreground">
                    <bdi>{l.sku}</bdi>
                  </span>
                </td>
                <td className="py-2 leading-9 tabular-nums">{l.qty}</td>
                <td className="py-2 leading-9 tabular-nums text-muted-foreground">{l.returnedQty || "—"}</td>
                <td className="py-2 leading-9 tabular-nums">{formatMoney(l.unitPrice)}</td>
                <td className="py-2">
                  {l.remaining === 0 ? (
                    <span className="leading-9 text-muted-foreground">أُرجع بالكامل</span>
                  ) : (
                    <>
                      <Input
                        aria-label={`الكمية المرتجعة: ${l.name}`}
                        type="number"
                        min={0}
                        max={l.remaining}
                        step={1}
                        placeholder="0"
                        value={qty[l.id] ?? ""}
                        onChange={(e) => setQty((q) => ({ ...q, [l.id]: e.target.value }))}
                        aria-invalid={l.invalid}
                      />
                      <p className={l.invalid ? "mt-1 text-xs text-destructive" : "mt-1 text-xs text-muted-foreground"}>
                        المتاح للإرجاع {l.remaining}
                      </p>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${uid}-reason`}>سبب الإرجاع</Label>
            <Input
              id={`${uid}-reason`}
              name="reason"
              required
              maxLength={200}
              placeholder="مثال: عيب مصنعي، غير مطابق للطلب"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <label htmlFor={`${uid}-restock`} className="flex items-start gap-2 text-sm">
            <input
              id={`${uid}-restock`}
              type="checkbox"
              name="restock"
              checked={restock}
              onChange={(e) => setRestock(e.target.checked)}
              className="mt-0.5 size-4"
            />
            <span>
              إرجاع البضاعة للمخزون
              <span className="block text-xs text-muted-foreground">
                ألغِ التحديد إذا كانت البضاعة تالفة ولا تصلح للبيع (لن يتغير المخزون)
              </span>
            </span>
          </label>
        </div>

        <div className="flex flex-col justify-center gap-1 rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">المبلغ المسترد</p>
          <p className="text-2xl font-bold tabular-nums">{formatCurrency(fromCents(refund.totalCents))}</p>
          {toCents(total) < toCents(subtotal) && (
            <p className="text-xs text-muted-foreground">محسوب بعد توزيع خصم الفاتورة على البنود</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !canSubmit}>
          {pending ? "جارٍ الحفظ…" : "تسجيل المرتجع"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
