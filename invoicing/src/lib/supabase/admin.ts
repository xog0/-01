import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * عميل بمفتاح service_role يتجاوز RLS.
 * يُستخدم فقط بعد التحقق من الصلاحية، أو لمسارات عامة/مجدولة محددة.
 */
export function createAdminClient() {
  return createClient(env.supabaseUrl(), env.serviceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
