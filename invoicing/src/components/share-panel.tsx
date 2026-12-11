"use client";
import { useActionState, useState } from "react";
import { emailDocument, markShared, revokePublicLink, type ShareState } from "@/app/(app)/share-actions";
import { normalizePhone, whatsappMessage, whatsappUrl } from "@/lib/share";

interface Props {
  kind: "quote" | "invoice" | "credit_note";
  id: string;
  publicUrl: string;
  email?: string | null;
  phone?: string | null;
  titleAr: string;
  titleEn: string;
  number: string;
  total: number;
  customer: string;
  company: string;
}

export function SharePanel(p: Props) {
  const [emailState, emailAction, sending] = useActionState<ShareState, FormData>(emailDocument, null);
  const [revokeState, revokeAction, revoking] = useActionState<ShareState, FormData>(revokePublicLink, null);
  const [phone, setPhone] = useState(p.phone ?? "");
  const [copied, setCopied] = useState(false);

  const openWhatsApp = () => {
    const text = whatsappMessage({ titleAr: p.titleAr, titleEn: p.titleEn, number: p.number, total: p.total, customer: p.customer, company: p.company, link: p.publicUrl });
    window.open(whatsappUrl(normalizePhone(phone), text), "_blank", "noopener,noreferrer");
    void markShared(p.kind, p.id);
  };

  return (
    <section className="card mb-6 grid gap-6 p-5 lg:grid-cols-2">
      <form action={emailAction} className="space-y-3">
        <h3 className="font-semibold">✉ إرسال بالبريد الإلكتروني</h3>
        <input type="hidden" name="kind" value={p.kind} />
        <input type="hidden" name="id" value={p.id} />
        <input name="to" type="email" required defaultValue={p.email ?? ""} placeholder="بريد العميل" className="input" dir="ltr" />
        <textarea name="message" rows={2} placeholder="رسالة إضافية (اختياري)" className="input" />
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={sending}>{sending ? "جارٍ الإرسال…" : "إرسال مع PDF"}</button>
          {emailState?.ok && <span className="text-sm text-emerald-700">{emailState.ok}</span>}
          {emailState?.error && <span className="text-sm text-red-600">{emailState.error}</span>}
        </div>
      </form>

      <div className="space-y-3">
        <h3 className="font-semibold">واتساب ورابط المشاركة</h3>
        <div className="flex gap-2">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx" className="input num" />
          <button type="button" onClick={openWhatsApp} className="btn whitespace-nowrap bg-[#25D366] text-white hover:bg-[#1ebe5a]">فتح واتساب</button>
        </div>
        <div className="flex gap-2">
          <input readOnly value={p.publicUrl} className="input text-xs" dir="ltr" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="btn-secondary btn-sm" onClick={async () => { await navigator.clipboard.writeText(p.publicUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
            {copied ? "تم النسخ ✓" : "نسخ"}
          </button>
        </div>
        <form action={revokeAction} className="flex items-center gap-3 text-xs text-slate-500">
          <input type="hidden" name="kind" value={p.kind} />
          <input type="hidden" name="id" value={p.id} />
          <span>الرابط يفتح المستند دون تسجيل دخول.</span>
          <button className="text-red-600 hover:underline" disabled={revoking}
            onClick={(e) => { if (!confirm("إبطال الرابط الحالي؟ لن يعمل الرابط المرسل سابقًا.")) e.preventDefault(); }}>
            إبطال الرابط العام
          </button>
          {revokeState?.ok && <span className="text-emerald-700">{revokeState.ok}</span>}
        </form>
      </div>
    </section>
  );
}
