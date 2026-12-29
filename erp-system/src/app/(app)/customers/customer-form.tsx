"use client";

import { useActionState, useId } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCustomerAction, updateCustomerAction, type CustomerActionState } from "./actions";

type Customer = { id: number; name: string; phone: string | null; email: string | null };

/** Add form (no customer) or edit form (with customer). */
export function CustomerForm({ customer }: { customer?: Customer }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(
    customer ? updateCustomerAction : createCustomerAction,
    {} as CustomerActionState,
  );
  // Successful "add" keeps the form empty; errors keep what was typed.
  const v = state.values;

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-3">
      {customer && <input type="hidden" name="id" value={customer.id} />}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-name`}>اسم العميل</Label>
        <Input id={`${uid}-name`} name="name" defaultValue={v?.name ?? customer?.name} required maxLength={120} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-phone`}>الهاتف (اختياري)</Label>
        <Input id={`${uid}-phone`} name="phone" dir="ltr" defaultValue={v?.phone ?? customer?.phone ?? ""} maxLength={30} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${uid}-email`}>البريد (اختياري)</Label>
        <Input id={`${uid}-email`} name="email" type="email" dir="ltr" defaultValue={v?.email ?? customer?.email ?? ""} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" disabled={pending}>
          {customer ? "حفظ التعديلات" : "إضافة عميل"}
        </Button>
        {customer && (
          <Button asChild variant="ghost">
            <Link href="/customers">إلغاء</Link>
          </Button>
        )}
        <FormMessage state={state} />
      </div>
    </form>
  );
}
