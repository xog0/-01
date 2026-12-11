import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { getSettings, loadEditorData } from "@/lib/documents";
import { todayRiyadh } from "@/lib/format";
import { RecurringForm } from "../recurring-form";

export const metadata = { title: "قالب فاتورة متكررة" };

export default async function NewRecurringPage() {
  const { supabase } = await requireUser();
  const [settings, data] = await Promise.all([getSettings(supabase), loadEditorData(supabase)]);
  return (
    <>
      <PageHeader title="قالب فاتورة متكررة" back="/recurring" />
      <RecurringForm {...data} initial={{ start_date: todayRiyadh(), due_days: settings.payment_terms_days, terms: settings.default_terms, items: [] }} />
    </>
  );
}
