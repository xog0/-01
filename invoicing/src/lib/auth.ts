import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** المستخدم الحالي وملفه — يعيد التوجيه لصفحة الدخول إن لم يكن مسجلًا أو كان معطلًا */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile || !profile.is_active) redirect("/login?error=inactive");
  return { supabase, user, profile, isAdmin: profile.role === "admin" };
});

export async function requireAdmin() {
  const ctx = await requireUser();
  if (!ctx.isAdmin) redirect("/?error=forbidden");
  return ctx;
}
