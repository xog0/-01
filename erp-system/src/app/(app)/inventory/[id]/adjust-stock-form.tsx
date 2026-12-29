"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adjustStockAction, type ActionState } from "../actions";

export function AdjustStockForm({ productId, currentStock }: { productId: number; currentStock: number }) {
  const [state, formAction, pending] = useActionState(adjustStockAction, {} as ActionState);
  const uid = useId(); // unique per instance (visited pages stay mounted, hidden)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-countedQty`}>الكمية الفعلية بعد الجرد</Label>
        <Input
          id={`${uid}-countedQty`}
          name="countedQty"
          type="number"
          min={0}
          step={1}
          defaultValue={currentStock}
          key={currentStock}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-reason`}>سبب التعديل</Label>
        <Input id={`${uid}-reason`} name="reason" required maxLength={200} placeholder="مثال: جرد شهري، تالف، فقد" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "جارٍ الحفظ…" : "تعديل الرصيد"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
