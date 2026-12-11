import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { loadEditorData } from "@/lib/documents";
import { gregorian } from "@/lib/format";
import { INVOICE_STATUS } from "@/lib/labels";
import type { DocItem, InvoiceStatus } from "@/lib/types";
import { RecurringForm } from "../recurring-form";
import { deleteRecurring, toggleRecurring } from "../actions";

export default async function RecurringDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: r } = await supabase.from("recurring_invoices").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const [data, { data: invoices }] = await Promise.all([
    loadEditorData(supabase),
    supabase.from("invoices").select("id,number,status,issue_date,total").eq("recurring_id", id).order("created_at", { ascending: false }).limit(24),
  ]);
  const hidden = <input type="hidden" name="id" value={id} />;
  return (
    <>
      <PageHeader back="/recurring" title={r.title}
        subtitle={r.is_active ? <>الفاتورة التالية: <span className="num">{gregorian(r.next_run_date)}</span></> : "القالب موقوف"}
        actions={<>
          <form action={toggleRecurring}>{hidden}<input type="hidden" name="active" value={String(!r.is_active)} />
            <button className={r.is_active ? "btn-secondary" : "btn-primary"}>{r.is_active ? "إيقاف مؤقت" : "تفعيل"}</button></form>
          <form action={deleteRecurring}>{hidden}<ConfirmSubmit className="btn-ghost text-red-600" message="حذف القالب؟">حذف</ConfirmSubmit></form>
        </>} />
      <Flash ok={sp.ok} error={sp.error} />
      {!!invoices?.length && (
        <section className="card mb-6 overflow-hidden">
          <h2 className="border-b p-4 font-semibold">الفواتير المنشأة من هذا القالب</h2>
          <table className="table"><tbody>{invoices.map((i) => (
            <tr key={i.id}><td><Link href={`/invoices/${i.id}`} className="num text-brand-700 hover:underline">{i.number ?? "مسودة"}</Link></td>
              <td className="num">{gregorian(i.issue_date)}</td>
              <td><Badge tone={INVOICE_STATUS[i.status as InvoiceStatus].tone}>{INVOICE_STATUS[i.status as InvoiceStatus].ar}</Badge></td>
              <td className="text-end"><Money value={i.total} /></td></tr>
          ))}</tbody></table>
        </section>
      )}
      <RecurringForm {...data} initial={{ ...r, items: (r.items as DocItem[]).map((i) => ({ ...i, description_en: i.description_en ?? "" })) }} />
    </>
  );
}
