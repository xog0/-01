"use client";

import { useActionState, useId } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupplierAction, updateSupplierAction, type SupplierActionState } from "./actions";

type Supplier = { id: number; name: string; phone: string | null; email: string | null };

/** Add form (no supplier) or edit form (with supplier). */
export function SupplierForm({ supplier }: { supplier?: Supplier }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(
    supplier ? updateSupplierAction : createSupplierAction,
    {} as SupplierActionState,
  );
  // Successful "add" keeps the form empty; errors keep what was typed.
  const v = state.values;

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-3">
      {supplier && <input type="hidden" name="id" value={supplier.id} />}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-name`}>اسم المورّد</Label>
        <Input id={`${uid}-name`} name="name" defaultValue={v?.name ?? supplier?.name} required maxLength={120} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-phone`}>الهاتف (اختياري)</Label>
        <Input id={`${uid}-phone`} name="phone" dir="ltr" defaultValue={v?.phone ?? supplier?.phone ?? ""} maxLength={30} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-email`}>البريد (اختياري)</Label>
        <Input id={`${uid}-email`} name="email" type="email" dir="ltr" defaultValue={v?.email ?? supplier?.email ?? ""} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" disabled={pending}>
          {supplier ? "حفظ التعديلات" : "إضافة مورّد"}
        </Button>
        {supplier && (
          <Button asChild variant="ghost">
            <Link href="/suppliers">إلغاء</Link>
          </Button>
        )}
        <FormMessage state={state} />
      </div>
    </form>
  );
}
