"use client";

import { useActionState, useId } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { createProductAction, updateProductAction, type ActionState } from "./actions";

export type ProductFormValues = {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  costPrice: string;
  sellPrice: string;
  reorderLevel: number;
  isActive: boolean;
};

type Props = {
  categories: { id: number; name: string }[];
  /** Present when editing; absent when creating. */
  product?: ProductFormValues;
};

export function ProductForm({ categories, product }: Props) {
  const isEdit = Boolean(product);
  // Unique ids: Next.js keeps visited pages mounted (hidden), so a fixed
  // id like "name" could appear twice and labels would point at the wrong input.
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const [state, formAction, pending] = useActionState(
    isEdit ? updateProductAction : createProductAction,
    {} as ActionState,
  );

  // After a failed submit, React resets the form to its defaults, so the
  // defaults come from what the user typed (state.values) when present.
  const v = state.values;
  const initial = {
    sku: v?.sku ?? product?.sku,
    name: v?.name ?? product?.name,
    categoryId: v?.categoryId ?? product?.categoryId ?? "",
    reorderLevel: v?.reorderLevel ?? product?.reorderLevel ?? 0,
    costPrice: v?.costPrice ?? product?.costPrice,
    sellPrice: v?.sellPrice ?? product?.sellPrice,
    initialStock: v?.initialStock ?? 0,
    isActive: v ? v.isActive === "on" : product?.isActive,
  };

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      {product && <input type="hidden" name="id" value={product.id} />}

      <Field label="كود الصنف (SKU)" id={id("sku")}>
        <Input id={id("sku")} name="sku" dir="ltr" defaultValue={initial.sku} required maxLength={32} placeholder="LAP-001" />
      </Field>
      <Field label="اسم الصنف" id={id("name")}>
        <Input id={id("name")} name="name" defaultValue={initial.name} required maxLength={120} />
      </Field>
      <Field label="التصنيف" id={id("categoryId")}>
        {/* key: a <select> ignores new defaults after a form reset, so remount it */}
        <NativeSelect key={String(initial.categoryId)} id={id("categoryId")} name="categoryId" defaultValue={initial.categoryId} required>
          <option value="" disabled>
            اختر التصنيف
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="حد الطلب" id={id("reorderLevel")} hint="يظهر تنبيه عندما يصل الرصيد إليه أو أقل">
        <Input id={id("reorderLevel")} name="reorderLevel" type="number" min={0} step={1} defaultValue={initial.reorderLevel} required />
      </Field>
      <Field label="سعر التكلفة" id={id("costPrice")}>
        <Input id={id("costPrice")} name="costPrice" inputMode="decimal" dir="ltr" defaultValue={initial.costPrice} required placeholder="0.00" />
      </Field>
      <Field label="سعر البيع" id={id("sellPrice")}>
        <Input id={id("sellPrice")} name="sellPrice" inputMode="decimal" dir="ltr" defaultValue={initial.sellPrice} required placeholder="0.00" />
      </Field>

      {isEdit ? (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="size-4" />
          الصنف نشط (غير النشط لا يظهر في البيع والشراء لاحقاً)
        </label>
      ) : (
        <Field label="الرصيد الافتتاحي" id={id("initialStock")} hint="يُسجَّل كحركة مخزون">
          <Input id={id("initialStock")} name="initialStock" type="number" min={0} step={1} defaultValue={initial.initialStock} required />
        </Field>
      )}

      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "جارٍ الحفظ…" : isEdit ? "حفظ التعديلات" : "إضافة الصنف"}
        </Button>
        <Button asChild variant="ghost">
          <Link href={product ? `/inventory/${product.id}` : "/inventory"}>إلغاء</Link>
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
