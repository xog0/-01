import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Flash, PageHeader } from "@/components/ui";
import { DocumentEditor } from "@/components/document-editor";
import { loadEditorData } from "@/lib/documents";
import type { DocItem, Invoice } from "@/lib/types";
import { saveInvoice } from "../../actions";

export default async function EditInvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { id } = await params;
  const { ok } = await searchParams;
  const { supabase } = await requireUser();
  const { data: inv } = await supabase.from("invoices").select("*, items:invoice_items(*)").eq("id", id)
    .order("position", { referencedTable: "invoice_items" }).maybeSingle<Invoice & { items: DocItem[] }>();
  if (!inv) notFound();
  if (inv.status !== "draft") redirect(`/invoices/${id}?error=${encodeURIComponent("الفاتورة الصادرة لا تُعدَّل")}`);
  const data = await loadEditorData(supabase);
  return (
    <>
      <PageHeader title="تعديل مسودة الفاتورة" back={`/invoices/${id}`} />
      <Flash ok={ok} />
      <DocumentEditor kind="invoice" action={saveInvoice} {...data}
        initial={{ id, customer_id: inv.customer_id, issue_date: inv.issue_date, end_date: inv.due_date,
          notes: inv.notes, terms: inv.terms, items: inv.items.map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), discount_percent: Number(i.discount_percent), vat_rate: Number(i.vat_rate) })) }} />
    </>
  );
}
