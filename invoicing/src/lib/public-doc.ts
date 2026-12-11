import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadDocument } from "@/lib/pdf/load";
import type { DocKind } from "@/lib/types";

const TOKEN = /^[0-9a-f]{48}$/;

/**
 * يبحث عن مستند برمزه العام. يُستخدم عميل الخدمة لأن الزائر غير مسجل،
 * لكن المطابقة تتم على الرمز العشوائي الكامل فقط، والمسودات لا تُعرض.
 */
export async function findPublicDocument(token: string) {
  if (!TOKEN.test(token)) return null;
  const admin = createAdminClient();
  for (const [kind, table] of [["invoice", "invoices"], ["quote", "quotes"], ["credit_note", "credit_notes"]] as [DocKind, string][]) {
    const { data } = await admin.from(table).select("id").eq("public_token", token).maybeSingle();
    if (!data) continue;
    const doc = await loadDocument(admin, kind, { token });
    if (!doc || doc.data.isDraft) return null;
    return { kind, ...doc };
  }
  return null;
}
