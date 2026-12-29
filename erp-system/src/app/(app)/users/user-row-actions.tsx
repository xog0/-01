"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { NativeSelect } from "@/components/ui/native-select";
import { changeRoleAction, setActiveAction, type ActionState } from "./actions";

type RoleOption = { id: number; description: string };

export function UserRowActions({
  user,
  roles,
}: {
  user: { id: string; name: string; isActive: boolean; roleId: number | null };
  roles: RoleOption[];
}) {
  // One state for both forms, so the row always shows the latest result.
  const [state, formAction, pending] = useActionState(
    (prev: ActionState, formData: FormData) =>
      formData.get("intent") === "role" ? changeRoleAction(prev, formData) : setActiveAction(prev, formData),
    {} as ActionState,
  );

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <form action={formAction} className="flex items-center gap-2">
          <input type="hidden" name="intent" value="role" />
          <input type="hidden" name="userId" value={user.id} />
          <NativeSelect
            name="roleId"
            aria-label={`دور ${user.name}`}
            defaultValue={user.roleId ?? ""}
            className="h-8 w-36"
          >
            <option value="" disabled>
              بدون دور
            </option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.description}
              </option>
            ))}
          </NativeSelect>
          <Button type="submit" size="sm" variant="outline" disabled={pending}>
            حفظ الدور
          </Button>
        </form>

        <form action={formAction}>
          <input type="hidden" name="intent" value="active" />
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="isActive" value={String(!user.isActive)} />
          <Button
            type="submit"
            size="sm"
            variant={user.isActive ? "ghost" : "secondary"}
            disabled={pending}
          >
            {user.isActive ? "تعطيل" : "تفعيل"}
          </Button>
        </form>
      </div>
      <FormMessage state={state} className="text-xs" />
    </div>
  );
}
