"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { deleteCustomerAction, type CustomerActionState } from "./actions";

export function DeleteCustomerButton({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState(deleteCustomerAction, {} as CustomerActionState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("حذف هذا العميل نهائياً؟")) e.preventDefault();
      }}
      className="flex items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="destructive" disabled={pending}>
        حذف العميل
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
