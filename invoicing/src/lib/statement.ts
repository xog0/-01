import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanySettings, Customer } from "@/lib/types";
import type { StatementLine } from "@/lib/pdf/template";
import { addDays, todayRiyadh } from "@/lib/format";

export function statementRange(sp: { from?: string; to?: string }) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  const to = sp.to && iso.test(sp.to) ? sp.to : todayRiyadh();
  const from = sp.from && iso.test(sp.from) ? sp.from : addDays(to, -90);
  return from <= to ? { from, to } : { from: to, to: from };
}

/** يحمّل كشف الحساب بصلاحيات المستخدم (RLS) */
export async function loadStatement(supabase: SupabaseClient, customerId: string, from: string, to: string) {
  const [{ data: customer }, { data: lines, error }, { data: seller }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customerId).maybeSingle<Customer>(),
    supabase.rpc("customer_statement", { p_customer: customerId, p_from: from, p_to: to }),
    supabase.from("company_settings").select("*").single<CompanySettings>(),
  ]);
  if (!customer || error) return null;
  return { customer, seller: seller!, lines: (lines ?? []) as StatementLine[] };
}
