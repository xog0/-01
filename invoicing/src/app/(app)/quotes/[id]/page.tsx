import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { AuditInfo, DocPreview } from "@/components/doc-preview";
import { SharePanel } from "@/components/share-panel";
import { env } from "@/lib/env";
import { QUOTE_STATUS } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { convertQuote, deleteQuote, duplicateQuote, setQuoteStatus } from "../actions";

type Row = Quote & { customer: { name_ar: string; email: string | null; phone: string | null } | null; creator: { full_name: string } | null; editor: { full_name: string } | null };

export default async function QuotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: q } = await supabase.from("quotes")
    .select("*, customer:customers(name_ar,email,phone), creator:profiles!quotes_created_by_fkey(full_name), editor:profiles!quotes_updated_by_fkey(full_name)")
    .eq("id", id).maybeSingle<Row>();
  if (!q) notFound();
  const { data: company } = await supabase.from("company_settings").select("name_ar").single();
  const s = QUOTE_STATUS[q.status];
  const editable = ["draft", "sent", "rejected"].includes(q.status);
  const expired = q.valid_until < new Date().toISOString().slice(0, 10) && ["draft", "sent"].includes(q.status);

  const StatusBtn = ({ status, label, cls = "btn-secondary" }: { status: string; label: string; cls?: string }) => (
    <form action={setQuoteStatus}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value={status} />
      <button className={cls}>{label}</button></form>
  );

  return (
    <>
      <PageHeader back="/quotes"
        title={<span className="flex items-center gap-3">عرض سعر <span className="num">{q.number}</span> <Badge tone={s.tone}>{s.ar}</Badge>{expired && <Badge tone="amber">منتهي الصلاحية</Badge>}</span>}
        subtitle={<>{q.customer?.name_ar} · <span className="num">{gregorian(q.issue_date)}</span> · الإجمالي <Money value={q.total} /> ر.س</>}
        actions={<>
          <a href={`/api/documents/quote/${q.id}/pdf`} className="btn-primary">تصدير PDF</a>
          {editable && <Link href={`/quotes/${q.id}/edit`} className="btn-secondary">تعديل</Link>}
          <form action={duplicateQuote}><input type="hidden" name="id" value={q.id} /><button className="btn-secondary">نسخ</button></form>
        </>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="card mb-6 flex flex-wrap items-center gap-2 p-4">
        <span className="me-2 text-sm text-slate-500">الإجراءات:</span>
        {q.status === "draft" && <StatusBtn status="sent" label="وسم كمُرسَل" />}
        {["draft", "sent", "rejected"].includes(q.status) && <StatusBtn status="accepted" label="✓ قبول العميل" />}
        {["draft", "sent"].includes(q.status) && <StatusBtn status="rejected" label="✕ رفض العميل" />}
        {q.status !== "converted" && q.status !== "rejected" && (
          <form action={convertQuote}><input type="hidden" name="id" value={q.id} />
            <ConfirmSubmit className="btn-primary" message="تحويل عرض السعر إلى فاتورة؟">تحويل إلى فاتورة ←</ConfirmSubmit></form>
        )}
        {q.status === "converted" && q.invoice_id && <Link href={`/invoices/${q.invoice_id}`} className="btn-secondary">عرض الفاتورة ←</Link>}
        {q.status === "draft" && (
          <form action={deleteQuote} className="ms-auto"><input type="hidden" name="id" value={q.id} />
            <ConfirmSubmit className="btn-ghost text-red-600" message="حذف المسودة نهائيًا؟">حذف</ConfirmSubmit></form>
        )}
      </div>

      <SharePanel kind="quote" id={q.id} publicUrl={`${env.appUrl()}/p/${q.public_token}`}
        email={q.customer?.email} phone={q.customer?.phone} titleAr="عرض السعر" titleEn="Quotation"
        number={q.number} total={Number(q.total)} customer={q.customer?.name_ar ?? ""} company={company?.name_ar ?? ""} />

      <DocPreview kind="quote" id={q.id} />
      <AuditInfo createdBy={q.creator?.full_name} createdAt={q.created_at} updatedBy={q.editor?.full_name} updatedAt={q.updated_at} />
    </>
  );
}
