"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { createUserAction, type ActionState } from "./actions";

type RoleOption = { id: number; description: string };

export function CreateUserForm({ roles }: { roles: RoleOption[] }) {
  const [state, formAction, pending] = useActionState(createUserAction, {} as ActionState);

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-name">الاسم</Label>
        <Input id="new-name" name="name" defaultValue={state.values?.name} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-email">البريد الإلكتروني</Label>
        <Input id="new-email" name="email" type="email" dir="ltr" defaultValue={state.values?.email} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">كلمة المرور</Label>
        <Input id="new-password" name="password" type="password" dir="ltr" autoComplete="new-password" minLength={8} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-role">الدور</Label>
        {/* key: a <select> ignores new defaults after a form reset, so remount it */}
        <NativeSelect key={state.values?.roleId ?? ""} id="new-role" name="roleId" required defaultValue={state.values?.roleId ?? ""}>
          <option value="" disabled>
            اختر دوراً
          </option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.description}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "جارٍ الإضافة…" : "إضافة مستخدم"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
