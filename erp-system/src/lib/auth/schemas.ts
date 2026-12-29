import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "البريد الإلكتروني غير صالح" })),
  password: z
    .string()
    .min(1, { error: "كلمة المرور مطلوبة" })
    .max(128, { error: "كلمة المرور طويلة جداً" }),
});

export type LoginInput = z.infer<typeof loginSchema>;
