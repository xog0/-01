import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Flash, PageHeader } from "@/components/ui";
import { DocumentEditor } from "@/components/document-editor";
import { loadEditorData } from "@/lib/documents";
import type { DocItem, Quote } from "@/lib/types";
import { saveQuote } from "../../actions";

export default async function EditQuotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { id } = await params;
  const { ok } = await searchParams;
  const { supabase } = await requireUser();
  const { data: quote } = await supabase.from("quotes").select("*, items:quote_items(*)").eq("id", id)
    .order("position", { referencedTable: "quote_items" }).maybeSingle<Quote & { items: DocItem[] }>();
  if (!quote) notFound();
  if (!["draft", "sent", "rejected"].includes(quote.status)) redirect(`/quotes/${id}`);
  const data = await loadEditorData(supabase);
  return (
    <>
      <PageHeader title={<>تعديل عرض السعر <span className="num">{quote.number}</span></>} back={`/quotes/${id}`} />
      <Flash ok={ok} />
      <DocumentEditor kind="quote" action={saveQuote} {...data}
        initial={{ id, customer_id: quote.customer_id, issue_date: quote.issue_date, end_date: quote.valid_until,
          notes: quote.notes, terms: quote.terms, items: quote.items.map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price), discount_percent: Number(i.discount_percent), vat_rate: Number(i.vat_rate) })) }} />
    </>
  );
}
