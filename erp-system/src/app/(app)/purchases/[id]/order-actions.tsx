"use client";

import { useActionState, useId } from "react";
import { PackageCheck, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { cancelPurchaseOrderAction, receivePurchaseOrderAction, type PurchaseActionState } from "../actions";

export function ReceiveOrderForm({ id }: { id: number }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(receivePurchaseOrderAction, {} as PurchaseActionState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("تأكيد استلام البضاعة؟ سيزيد رصيد الأصناف ولا يمكن التراجع.")) e.preventDefault();
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`${uid}-cost`} className="flex items-center gap-2 text-sm">
        <input id={`${uid}-cost`} type="checkbox" name="updateCost" defaultChecked className="size-4" />
        تحديث سعر التكلفة للأصناف إلى تكلفة هذا الأمر
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          <PackageCheck aria-hidden />
          {pending ? "جارٍ الاستلام…" : "استلام البضاعة"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function CancelOrderForm({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState(cancelPurchaseOrderAction, {} as PurchaseActionState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("إلغاء أمر الشراء؟")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="outline" disabled={pending}>
        <XCircle aria-hidden />
        إلغاء الأمر
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
