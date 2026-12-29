"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PERMISSION_MODULES, PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { normalizePermissions } from "@/lib/roles/rules";
import { submitWithoutReset } from "@/lib/use-controlled-form";
import { createRoleAction, updateRoleAction, type RoleActionState } from "./actions";

type Role = { id: number; name: string; label: string; permissions: string[] };

const byModule = Object.keys(PERMISSION_MODULES).map((module) => ({
  module,
  title: PERMISSION_MODULES[module as keyof typeof PERMISSION_MODULES],
  keys: (Object.keys(PERMISSIONS) as Permission[]).filter((k) => k.startsWith(`${module}.`)),
}));

/** Create form (no role) or edit form (with role). */
export function RoleForm({ role }: { role?: Role }) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(role ? updateRoleAction : createRoleAction, {} as RoleActionState);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(role?.permissions ?? []));
  const [label, setLabel] = useState(role?.label ?? "");
  const [name, setName] = useState("");

  // Mirrors the server rule: choosing any action also grants that module's ".read".
  const effective = new Set<string>(normalizePermissions([...selected]));
  const toggle = (key: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(key);
      else {
        next.delete(key);
        // Unticking ".read" also removes the module's other actions (they need it).
        if (key.endsWith(".read")) for (const k of current) if (k.startsWith(key.split(".")[0] + ".")) next.delete(k);
      }
      return next;
    });
  const toggleModule = (keys: Permission[], on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const k of keys) {
        if (on) next.add(k);
        else next.delete(k);
      }
      return next;
    });

  return (
    <form onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-6">
      {role && <input type="hidden" name="id" value={role.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${uid}-label`}>اسم الدور</Label>
          <Input
            id={`${uid}-label`}
            name="label"
            required
            maxLength={60}
            placeholder="مثال: مشرف مبيعات"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        {role ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">المعرّف</span>
            <p className="flex h-9 items-center font-mono text-sm text-muted-foreground" dir="ltr">
              <span className="block w-full text-end">{role.name}</span>
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${uid}-name`}>المعرّف (بالإنجليزية)</Label>
            <Input
              id={`${uid}-name`}
              name="name"
              dir="ltr"
              required
              maxLength={32}
              placeholder="sales_lead"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">حروف إنجليزية صغيرة وأرقام و - و _ . لا يتغير بعد الإنشاء.</p>
          </div>
        )}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">الصلاحيات ({effective.size})</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {byModule.map(({ module, title, keys }) => {
            const allOn = keys.every((k) => effective.has(k));
            return (
              <div key={module} className="rounded-lg border p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{title}</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => toggleModule(keys, !allOn)}>
                    {allOn ? "إلغاء الكل" : "تحديد الكل"}
                  </Button>
                </div>
                <ul className="flex flex-col gap-2">
                  {keys.map((key) => {
                    const implied = effective.has(key) && !selected.has(key);
                    return (
                      <li key={key}>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="permissions"
                            value={key}
                            checked={effective.has(key)}
                            // A ".read" required by a chosen action stays on (the server adds it anyway).
                            disabled={implied}
                            onChange={(e) => toggle(key, e.target.checked)}
                            className="size-4"
                          />
                          {PERMISSIONS[key]}
                          {implied && <span className="text-xs text-muted-foreground">(مطلوبة)</span>}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || effective.size === 0 || label.trim().length < 2}>
          {pending ? "جارٍ الحفظ…" : role ? "حفظ التعديلات" : "إنشاء الدور"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/roles">إلغاء</Link>
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
