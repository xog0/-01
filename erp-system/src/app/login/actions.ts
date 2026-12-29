"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";

import { signIn } from "@/auth";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { loginSchema } from "@/lib/auth/schemas";
import { createRateLimiter } from "@/lib/rate-limit";

export type LoginState = { error?: string; email?: string };

// 5 failed-or-not attempts per 15 minutes for each IP + email pair.
const loginLimiter = createRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")) : "";

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة", email };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${ip}:${parsed.data.email}`;
  const { allowed, retryAfterMs } = loginLimiter.hit(key);
  if (!allowed) {
    const minutes = Math.ceil(retryAfterMs / 60000);
    return { error: `محاولات كثيرة. حاول مرة أخرى بعد ${minutes} دقيقة.`, email };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      // Same message for unknown email, wrong password or inactive account.
      return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة", email };
    }
    throw error;
  }

  loginLimiter.reset(key);
  redirect(safeRedirectPath(formData.get("callbackUrl")));
}
