import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { esc } from "@/lib/pdf/template";
import { money, gregorian } from "@/lib/format";
import { INVOICE_TYPE } from "@/lib/labels";
import type { DocKind, InvoiceType } from "@/lib/types";

let client: Resend | null = null;
const resend = () => (client ??= new Resend(env.resendKey()));

export interface Attachment { filename: string; content: Buffer }

export async function sendEmail(args: { to: string; subject: string; html: string; text: string; attachments?: Attachment[] }) {
  const { data, error } = await resend().emails.send({
    from: env.emailFrom(),
    to: [args.to],
    replyTo: env.emailReplyTo(),
    subject: args.subject,
    html: args.html,
    text: args.text,
    attachments: args.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
  });
  if (error) throw new Error(error.message);
  return data?.id;
}

export function docTitle(kind: DocKind, invoiceType?: InvoiceType) {
  if (kind === "quote") return { ar: "عرض السعر", en: "Quotation" };
  if (kind === "credit_note") return { ar: "الإشعار الدائن", en: "Credit Note" };
  return INVOICE_TYPE[invoiceType ?? "standard"];
}

function layout(company: string, arBody: string, enBody: string, link?: string) {
  const button = link
    ? `<p style="margin:24px 0;text-align:center"><a href="${esc(link)}" style="background:#187257;color:#fff;padding:10px 22px;border-radius:8px;text-decoration:none;font-weight:600">عرض المستند · View document</a></p>`
    : "";
  return `<!DOCTYPE html><html><body style="margin:0;background:#f1f5f9;font-family:Tahoma,Arial,sans-serif">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:#135a45;color:#fff;padding:16px 24px;font-size:18px;font-weight:bold" dir="rtl">${esc(company)}</div>
    <div style="padding:24px;font-size:15px;line-height:1.8;color:#1e293b" dir="rtl">${arBody}</div>
    ${button}
    <div style="padding:0 24px 24px;font-size:14px;line-height:1.7;color:#475569;border-top:1px solid #f1f5f9" dir="ltr"><br>${enBody}</div>
  </div></body></html>`;
}

/** رسالة إرسال المستند (ثنائية اللغة) */
export function documentEmail(p: {
  kind: DocKind; invoiceType?: InvoiceType; number: string; total: number; customerAr: string; customerEn?: string | null;
  company: string; companyEn?: string | null; endDate?: string | null; link: string; message?: string | null;
}) {
  const t = docTitle(p.kind, p.invoiceType);
  const amount = `${money(p.total)} ر.س`;
  const due = p.kind === "invoice" && p.endDate ? `<br>تاريخ الاستحقاق: <b>${esc(gregorian(p.endDate))}</b>` : "";
  const valid = p.kind === "quote" && p.endDate ? `<br>العرض صالح حتى: <b>${esc(gregorian(p.endDate))}</b>` : "";
  const custom = p.message ? `<p style="background:#f8fafc;padding:12px;border-radius:8px">${esc(p.message).replace(/\n/g, "<br>")}</p>` : "";
  const ar = `مرحبًا ${esc(p.customerAr)}،<br><br>
    نرفق لكم ${esc(t.ar)} رقم <b>${esc(p.number)}</b> بمبلغ إجمالي <b>${esc(amount)}</b> شامل ضريبة القيمة المضافة.${due}${valid}
    ${custom}<br>مع خالص التحية،<br>${esc(p.company)}`;
  const enDue = p.kind === "invoice" && p.endDate ? `<br>Due date: <b>${esc(gregorian(p.endDate))}</b>` : "";
  const en = `Dear ${esc(p.customerEn || p.customerAr)},<br><br>
    Please find attached ${esc(t.en)} No. <b>${esc(p.number)}</b> for a total of <b>SAR ${esc(money(p.total))}</b> (VAT inclusive).${enDue}
    <br><br>Best regards,<br>${esc(p.companyEn || p.company)}`;
  return {
    subject: `${t.ar} ${p.number} | ${t.en} ${p.number} — ${p.company}`,
    html: layout(p.company, ar, en, p.link),
    text: `مرحبًا ${p.customerAr}،\nنرفق لكم ${t.ar} رقم ${p.number} بمبلغ ${amount}.\n${p.message ? p.message + "\n" : ""}${p.link}\n\nDear ${p.customerEn || p.customerAr}, please find attached ${t.en} ${p.number} (SAR ${money(p.total)}).\n${p.link}`,
  };
}

/** رسالة تذكير بالدفع */
export function reminderEmail(p: {
  kind: "before" | "due" | "after"; days: number; number: string; balance: number; dueDate: string;
  customerAr: string; customerEn?: string | null; company: string; companyEn?: string | null; link: string; iban?: string | null;
}) {
  const ar = {
    before: `نذكّركم بأن الفاتورة رقم <b>${esc(p.number)}</b> تستحق بعد ${p.days} ${p.days === 1 ? "يوم" : p.days === 2 ? "يومين" : p.days <= 10 ? "أيام" : "يومًا"} بتاريخ <b>${esc(gregorian(p.dueDate))}</b>.`,
    due: `نذكّركم بأن الفاتورة رقم <b>${esc(p.number)}</b> تستحق <b>اليوم</b>.`,
    after: `نود إشعاركم بأن الفاتورة رقم <b>${esc(p.number)}</b> متأخرة السداد منذ ${p.days} ${p.days <= 10 ? "أيام" : "يومًا"} (تاريخ الاستحقاق ${esc(gregorian(p.dueDate))}).`,
  }[p.kind];
  const en = {
    before: `This is a friendly reminder that invoice <b>${esc(p.number)}</b> is due in ${p.days} day(s) on <b>${esc(gregorian(p.dueDate))}</b>.`,
    due: `This is a friendly reminder that invoice <b>${esc(p.number)}</b> is due <b>today</b>.`,
    after: `Invoice <b>${esc(p.number)}</b> is now ${p.days} day(s) overdue (due ${esc(gregorian(p.dueDate))}).`,
  }[p.kind];
  const iban = p.iban ? `<br>الآيبان: <b dir="ltr">${esc(p.iban)}</b>` : "";
  const subjects = { before: "تذكير بموعد سداد", due: "تستحق اليوم", after: "فاتورة متأخرة السداد" };
  const subjectsEn = { before: "Payment reminder", due: "Due today", after: "Overdue invoice" };
  return {
    subject: `${subjects[p.kind]}: ${p.number} | ${subjectsEn[p.kind]} — ${p.company}`,
    html: layout(p.company,
      `مرحبًا ${esc(p.customerAr)}،<br><br>${ar}<br>المبلغ المتبقي: <b>${esc(money(p.balance))} ر.س</b>${iban}<br><br>إن كنتم قد سددتم المبلغ فنرجو تجاهل هذه الرسالة.<br><br>مع التحية،<br>${esc(p.company)}`,
      `Dear ${esc(p.customerEn || p.customerAr)},<br><br>${en}<br>Balance due: <b>SAR ${esc(money(p.balance))}</b><br><br>If you have already paid, please disregard this message.<br><br>Regards,<br>${esc(p.companyEn || p.company)}`,
      p.link),
    text: `${p.customerAr}: ${subjects[p.kind]} — ${p.number} — ${money(p.balance)} SAR\n${p.link}`,
  };
}
