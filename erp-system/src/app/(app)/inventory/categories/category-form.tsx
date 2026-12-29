"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { createCategoryAction, type ActionState } from "../actions";

export function CategoryForm() {
  const [state, formAction, pending] = useActionState(createCategoryAction, {} as ActionState);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <Input name="name" placeholder="اسم التصنيف" aria-label="اسم التصنيف" required maxLength={60} className="w-64" />
      <Button type="submit" disabled={pending}>
        إضافة تصنيف
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
