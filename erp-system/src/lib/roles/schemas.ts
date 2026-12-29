import { z } from "zod";

const label = z
  .string()
  .trim()
  .min(2, { error: "اسم الدور قصير جداً" })
  .max(60, { error: "اسم الدور طويل جداً" });

/** Permission checkboxes arrive as repeated "permissions" form fields. */
const permissions = z.array(z.string().max(64)).max(100);

export const createRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_-]{1,31}$/, { error: "المعرّف: حروف إنجليزية صغيرة وأرقام و - و _ (يبدأ بحرف)" }),
  label,
  permissions,
});

export const updateRoleSchema = z.object({
  id: z.coerce.number().int().positive(),
  label,
  permissions,
});

/** Reads a role form, including every checked "permissions" value. */
export function readRoleForm(formData: FormData) {
  return {
    id: formData.get("id") ?? undefined,
    name: formData.get("name") ?? undefined,
    label: formData.get("label") ?? "",
    permissions: formData.getAll("permissions").filter((v): v is string => typeof v === "string"),
  };
}
