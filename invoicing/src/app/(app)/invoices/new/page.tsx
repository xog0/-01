import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { DocumentEditor } from "@/components/document-editor";
import { getSettings, loadEditorData } from "@/lib/documents";
import { addDays, todayRiyadh } from "@/lib/format";
import { saveInvoice } from "../actions";

export const metadata = { title: "فاتورة جديدة" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  const { supabase } = await requireUser();
  const [settings, data] = await Promise.all([getSettings(supabase), loadEditorData(supabase)]);
  const today = todayRiyadh();
  return (
    <>
      <PageHeader title="فاتورة جديدة" subtitle="تُحفظ كمسودة، ثم تُصدر برقم متسلسل" back="/invoices" />
      <DocumentEditor kind="invoice" action={saveInvoice} {...data}
        initial={{ customer_id: customer, issue_date: today, end_date: addDays(today, settings.payment_terms_days),
          terms: settings.default_terms, notes: settings.default_notes, items: [] }} />
    </>
  );
}
