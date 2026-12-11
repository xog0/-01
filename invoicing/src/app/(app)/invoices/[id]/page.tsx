import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { AuditInfo, DocPreview } from "@/components/doc-preview";
import { SharePanel } from "@/components/share-panel";
import { INVOICE_STATUS, INVOICE_TYPE, PAYMENT_METHOD } from "@/lib/labels";
import { gregorian, todayRiyadh } from "@/lib/format";
import { env } from "@/lib/env";
import type { Invoice, PaymentMethod } from "@/lib/types";
import { deleteInvoice, duplicateInvoice, issueInvoice, markInvoiceSent } from "../actions";
import { PaymentForm } from "../../payments/payment-form";
import { deletePayment } from "../../payments/actions";

type Row = Invoice & {
  customer: { name_ar: string; email: string | null; phone: string | null } | null;
  payments: { id: string; amount: number; method: PaymentMethod; paid_on: string; reference: string | null; notes: string | null; creator: { full_name: string } | null }[];
  creator: { full_name: string } | null;
  editor: { full_name: string } | null;
  quote: { id: string; number: string } | null;
  credit_notes: { id: string; number: string; total: number; issue_date: string; reason: string }[];
};

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, isAdmin } = await requireUser();
  const { data: inv } = await supabase.from("invoices")
    .select(`*, customer:customers(name_ar,email,phone), payments(id,amount,method,paid_on,reference,notes,creator:profiles(full_name)), creator:profiles!invoices_created_by_fkey(full_name),
      editor:profiles!invoices_updated_by_fkey(full_name), quote:quotes!invoices_quote_id_fkey(id,number),
      credit_notes(id,number,total,issue_date,reason)`)
    .eq("id", id).maybeSingle<Row>();
  if (!inv) notFound();

  const { data: company } = await supabase.from("company_settings").select("name_ar").single();
  const s = INVOICE_STATUS[inv.status];
  const t = INVOICE_TYPE[inv.invoice_type];
  const balance = Number(inv.balance);
  const isDraft = inv.status === "draft";
  const canPay = !isDraft && inv.status !== "cancelled" && balance > 0;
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

      {!isDraft && (
        <SharePanel kind="invoice" id={inv.id} publicUrl={`${env.appUrl()}/p/${inv.public_token}`}
          email={inv.customer?.email} phone={inv.customer?.phone} titleAr={t.ar} titleEn={t.en}
          number={inv.number!} total={Number(inv.total)} customer={inv.customer?.name_ar ?? ""} company={company?.name_ar ?? ""} />
      )}

      {!isDraft && (
        <section className="card mb-6 overflow-hidden">
          <h2 className="border-b p-4 font-semibold">الدفعات</h2>
          <table className="table"><tbody>
            {inv.payments.map((p) => (
              <tr key={p.id}>
                <td className="num">{gregorian(p.paid_on)}</td>
                <td>{PAYMENT_METHOD[p.method].ar}</td>
                <td className="num">{p.reference ?? ""}</td>
                <td className="text-slate-500">{p.creator?.full_name}{p.notes ? ` — ${p.notes}` : ""}</td>
                <td className="text-end font-medium"><Money value={p.amount} /></td>
                <td className="w-16">{isAdmin && (
                  <form action={deletePayment}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="invoice_id" value={inv.id} />
                    <ConfirmSubmit className="btn-ghost btn-sm text-red-600" message="حذف الدفعة؟ ستُحدَّث حالة الفاتورة تلقائيًا.">حذف</ConfirmSubmit></form>
                )}</td>
              </tr>
            ))}
            {!inv.payments.length && <tr><td className="text-slate-500">لا توجد دفعات مسجلة</td></tr>}
          </tbody></table>
          {canPay && <PaymentForm invoiceId={inv.id} balance={balance} today={todayRiyadh()} />}
        </section>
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
