import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { AuditInfo, DocPreview } from "@/components/doc-preview";
import { INVOICE_STATUS, INVOICE_TYPE } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { Invoice } from "@/lib/types";
import { deleteInvoice, duplicateInvoice, issueInvoice, markInvoiceSent } from "../actions";

type Row = Invoice & {
  customer: { name_ar: string } | null;
  creator: { full_name: string } | null;
  editor: { full_name: string } | null;
  quote: { id: string; number: string } | null;
  credit_notes: { id: string; number: string; total: number; issue_date: string; reason: string }[];
};

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: inv } = await supabase.from("invoices")
    .select(`*, customer:customers(name_ar), creator:profiles!invoices_created_by_fkey(full_name),
      editor:profiles!invoices_updated_by_fkey(full_name), quote:quotes!invoices_quote_id_fkey(id,number),
      credit_notes(id,number,total,issue_date,reason)`)
    .eq("id", id).maybeSingle<Row>();
  if (!inv) notFound();

  const s = INVOICE_STATUS[inv.status];
  const isDraft = inv.status === "draft";
  const canCredit = !isDraft && inv.status !== "cancelled";
  const hidden = <input type="hidden" name="id" value={inv.id} />;

  return (
    <>
      <PageHeader back="/invoices"
        title={<span className="flex flex-wrap items-center gap-3">{INVOICE_TYPE[inv.invoice_type].ar} <span className="num">{inv.number ?? "(مسودة)"}</span> <Badge tone={s.tone}>{s.ar}</Badge></span>}
        subtitle={<>{inv.customer?.name_ar} · <span className="num">{gregorian(inv.issue_date)}</span> · الاستحقاق <span className="num">{gregorian(inv.due_date)}</span>
          {inv.quote && <> · من عرض <Link className="num text-brand-700 hover:underline" href={`/quotes/${inv.quote.id}`}>{inv.quote.number}</Link></>}</>}
        actions={<>
          <a href={`/api/documents/invoice/${inv.id}/pdf`} className={isDraft ? "btn-secondary" : "btn-primary"}>{isDraft ? "معاينة PDF" : "تصدير PDF"}</a>
          {isDraft && <Link href={`/invoices/${inv.id}/edit`} className="btn-secondary">تعديل</Link>}
          <form action={duplicateInvoice}>{hidden}<button className="btn-secondary">نسخ</button></form>
        </>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      {isDraft ? (
        <div className="card mb-6 flex flex-wrap items-center gap-3 border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-900">هذه مسودة غير مرقّمة. عند الإصدار يُسند رقم متسلسل ويُولَّد رمز QR ولا يمكن تعديلها بعد ذلك.</p>
          <form action={issueInvoice}>{hidden}<ConfirmSubmit className="btn-primary" message="إصدار الفاتورة؟ لن يمكن تعديلها أو حذفها بعد الإصدار.">إصدار الفاتورة</ConfirmSubmit></form>
          <form action={deleteInvoice} className="ms-auto">{hidden}<ConfirmSubmit className="btn-ghost text-red-600" message="حذف المسودة نهائيًا؟">حذف المسودة</ConfirmSubmit></form>
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-4">
            <div className="card p-4"><div className="text-sm text-slate-500">الإجمالي</div><div className="mt-1 text-xl font-bold"><Money value={inv.total} /></div></div>
            <div className="card p-4"><div className="text-sm text-slate-500">المدفوع</div><div className="mt-1 text-xl font-bold text-emerald-700"><Money value={inv.amount_paid} /></div></div>
            <div className="card p-4"><div className="text-sm text-slate-500">إشعارات دائنة</div><div className="mt-1 text-xl font-bold"><Money value={inv.amount_credited} /></div></div>
            <div className="card p-4"><div className="text-sm text-slate-500">المتبقي</div><div className={`mt-1 text-xl font-bold ${Number(inv.balance) > 0 ? "text-red-600" : ""}`}><Money value={inv.balance} /></div></div>
          </div>
          <div className="card mb-6 flex flex-wrap items-center gap-2 p-4">
            <span className="me-2 text-sm text-slate-500">الإجراءات:</span>
            {(inv.status === "issued" || inv.status === "overdue") && !inv.sent_at && (
              <form action={markInvoiceSent}>{hidden}<button className="btn-secondary">وسم كمُرسلة</button></form>
            )}
            {canCredit && <Link href={`/invoices/${inv.id}/credit-note`} className="btn-secondary">إصدار إشعار دائن (إلغاء / مرتجع)</Link>}
          </div>
        </>
      )}

      {inv.credit_notes.length > 0 && (
        <section className="card mb-6 overflow-hidden">
          <h2 className="border-b p-4 font-semibold">الإشعارات الدائنة</h2>
          <table className="table"><tbody>
            {inv.credit_notes.map((c) => (
              <tr key={c.id}><td><Link href={`/credit-notes/${c.id}`} className="num text-brand-700 hover:underline">{c.number}</Link></td>
                <td className="num">{gregorian(c.issue_date)}</td><td>{c.reason}</td><td className="text-end"><Money value={c.total} /></td></tr>
            ))}
          </tbody></table>
        </section>
      )}

      <DocPreview kind="invoice" id={inv.id} />
      <AuditInfo createdBy={inv.creator?.full_name} createdAt={inv.created_at} updatedBy={inv.editor?.full_name} updatedAt={inv.updated_at} />
    </>
  );
}
