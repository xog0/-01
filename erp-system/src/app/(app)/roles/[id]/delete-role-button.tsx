"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { deleteRoleAction, type RoleActionState } from "../actions";

export function DeleteRoleButton({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState(deleteRoleAction, {} as RoleActionState);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("حذف هذا الدور نهائياً؟")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="destructive" disabled={pending}>
        حذف الدور
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
