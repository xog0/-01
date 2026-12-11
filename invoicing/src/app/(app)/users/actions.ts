"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { dbError, withMessage } from "@/lib/errors";

const password = z.string().min(10, "كلمة المرور 10 أحرف على الأقل")
  .regex(/[A-Za-z]/, "كلمة المرور يجب أن تحتوي حروفًا").regex(/\d/, "كلمة المرور يجب أن تحتوي أرقامًا");

const createSchema = z.object({
  full_name: z.string().trim().min(2, "الاسم مطلوب"),
  email: z.email("بريد غير صحيح"),
  password,
  role: z.enum(["admin", "sales"]),
});

export async function createUser(formData: FormData) {
  await requireAdmin();
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(withMessage("/users", "error", parsed.error.issues[0].message));
  const { email, password, full_name, role } = parsed.data;
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { full_name },
    app_metadata: { role }, // يقرؤه مشغّل handle_new_user
  });
  if (error) redirect(withMessage("/users", "error", error.message.includes("already") ? "البريد مسجل مسبقًا" : "تعذّر إنشاء المستخدم"));
  revalidatePath("/users");
  redirect(withMessage("/users", "ok", `تم إنشاء حساب ${full_name}`));
}

export async function updateUser(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const role = z.enum(["admin", "sales"]).parse(formData.get("role"));
  const is_active = formData.get("is_active") === "on";
  if (id === user.id && (!is_active || role !== "admin")) {
    redirect(withMessage("/users", "error", "لا يمكنك تعطيل حسابك أو إزالة صلاحية المدير عن نفسك"));
  }
  const { error } = await supabase.from("profiles").update({ role, is_active }).eq("id", id);
  if (error) redirect(withMessage("/users", "error", dbError(error)));
  // الحساب المعطل يُمنع من تسجيل الدخول أيضًا
  await createAdminClient().auth.admin.updateUserById(id, { ban_duration: is_active ? "none" : "876000h" });
  revalidatePath("/users");
  redirect(withMessage("/users", "ok", "تم التحديث"));
}

export async function resetPassword(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const parsed = password.safeParse(formData.get("password"));
  if (!parsed.success) redirect(withMessage("/users", "error", parsed.error.issues[0].message));
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password: parsed.data });
  if (error) redirect(withMessage("/users", "error", "تعذّر تغيير كلمة المرور"));
  redirect(withMessage("/users", "ok", "تم تغيير كلمة المرور"));
}
