import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { DocumentEditor } from "@/components/document-editor";
import { getSettings, loadEditorData } from "@/lib/documents";
import { addDays, todayRiyadh } from "@/lib/format";
import { saveQuote } from "../actions";

export const metadata = { title: "عرض سعر جديد" };

export default async function NewQuotePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  const { supabase } = await requireUser();
  const [settings, data] = await Promise.all([getSettings(supabase), loadEditorData(supabase)]);
  const today = todayRiyadh();
  return (
    <>
      <PageHeader title="عرض سعر جديد" back="/quotes" />
      <DocumentEditor kind="quote" action={saveQuote} {...data}
        initial={{ customer_id: customer, issue_date: today, end_date: addDays(today, settings.quote_validity_days),
          terms: settings.default_terms, notes: settings.default_notes, items: [] }} />
    </>
  );
}
