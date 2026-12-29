import { z } from "zod";

const userId = z.string().min(1).max(64);
const roleId = z.coerce.number().int().positive({ error: "اختر دوراً" });

export const createUserSchema = z.object({
  name: z.string().trim().min(2, { error: "الاسم قصير جداً" }).max(100, { error: "الاسم طويل جداً" }),
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "البريد الإلكتروني غير صالح" })),
  password: z
    .string()
    .min(8, { error: "كلمة المرور 8 أحرف على الأقل" })
    .max(128, { error: "كلمة المرور طويلة جداً" }),
  roleId,
});

export const changeRoleSchema = z.object({ userId, roleId });

export const setActiveSchema = z.object({
  userId,
  isActive: z.enum(["true", "false"]).transform((v) => v === "true"),
});
