"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { deleteSupplierAction, type SupplierActionState } from "./actions";

export function DeleteSupplierButton({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState(deleteSupplierAction, {} as SupplierActionState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("حذف هذا المورّد نهائياً؟")) e.preventDefault();
      }}
      className="flex items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="destructive" disabled={pending}>
        حذف المورّد
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
