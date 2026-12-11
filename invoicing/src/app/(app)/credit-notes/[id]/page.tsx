import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Flash, Money, PageHeader } from "@/components/ui";
import { AuditInfo, DocPreview } from "@/components/doc-preview";
import { gregorian } from "@/lib/format";
import { env } from "@/lib/env";
import { SharePanel } from "@/components/share-panel";
import type { CreditNote } from "@/lib/types";

type Row = CreditNote & { invoice: { id: string; number: string }; customer: { name_ar: string; email: string | null; phone: string | null }; creator: { full_name: string } | null };

export default async function CreditNotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: cn } = await supabase.from("credit_notes")
    .select("*, invoice:invoices(id,number), customer:customers(name_ar,email,phone), creator:profiles!credit_notes_created_by_fkey(full_name)")
    .eq("id", id).maybeSingle<Row>();
  if (!cn) notFound();
  return (
    <>
      <PageHeader back="/credit-notes"
        title={<>إشعار دائن <span className="num">{cn.number}</span></>}
        subtitle={<>للفاتورة <Link href={`/invoices/${cn.invoice.id}`} className="num text-brand-700 hover:underline">{cn.invoice.number}</Link> · <span className="num">{gregorian(cn.issue_date)}</span> · <Money value={cn.total} /> ر.س</>}
        actions={<a href={`/api/documents/credit_note/${cn.id}/pdf`} className="btn-primary">تصدير PDF</a>} />
      <Flash ok={sp.ok} error={sp.error} />
      <SharePanel kind="credit_note" id={cn.id} publicUrl={`${env.appUrl()}/p/${cn.public_token}`}
        email={cn.customer.email} phone={cn.customer.phone} titleAr="الإشعار الدائن" titleEn="Credit Note"
        number={cn.number} total={Number(cn.total)} customer={cn.customer.name_ar} company={cn.seller_snapshot.name_ar ?? ""} />
      <DocPreview kind="credit_note" id={cn.id} />
      <AuditInfo createdBy={cn.creator?.full_name} createdAt={cn.created_at} />
    </>
  );
}
