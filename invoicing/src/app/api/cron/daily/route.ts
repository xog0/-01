import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { documentEmail, reminderEmail, sendEmail } from "@/lib/email";
import { loadDocument, pdfFileName } from "@/lib/pdf/load";
import { renderDocumentHtml } from "@/lib/pdf/template";
import { htmlToPdf } from "@/lib/pdf/render";
import { storePdf } from "@/lib/pdf/store";
import type { CompanySettings } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const MAX_EMAILS_PER_RUN = 100;

function authorized(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.cronSecret()}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * المهمة اليومية (Vercel Cron 03:00 UTC = 06:00 الرياض):
 * 1) وسم المتأخرات  2) إنشاء الفواتير المتكررة وإرسال المطلوب منها  3) تذكيرات الدفع
 */
export async function GET(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const admin = createAdminClient();
  const report = { overdue: 0, recurring_created: 0, recurring_sent: 0, reminders_sent: 0, errors: [] as string[] };
  let emailsLeft = MAX_EMAILS_PER_RUN;

  // 1) المتأخرات
  const overdue = await admin.rpc("mark_overdue_invoices");
  if (overdue.error) report.errors.push(`overdue: ${overdue.error.message}`);
  else report.overdue = overdue.data ?? 0;

  // 2) الفواتير المتكررة
  const recurring = await admin.rpc("run_recurring_invoices");
  if (recurring.error) report.errors.push(`recurring: ${recurring.error.message}`);
  for (const row of (recurring.data ?? []) as { invoice_id: string; auto_send: boolean }[]) {
    report.recurring_created++;
    if (!row.auto_send || emailsLeft <= 0) continue;
    try {
      const doc = await loadDocument(admin, "invoice", { id: row.invoice_id });
      const to = doc?.raw.customer?.email;
      if (!doc || !to) continue;
      const pdf = await htmlToPdf(await renderDocumentHtml(doc.data, { mode: "pdf" }));
      await storePdf("invoice", row.invoice_id, doc.data.number!, pdf);
      const mail = documentEmail({
        kind: "invoice", invoiceType: doc.data.invoiceType, number: doc.data.number!, total: doc.data.totals.total,
        customerAr: doc.data.buyer.name_ar ?? "", customerEn: doc.data.buyer.name_en, company: doc.data.seller.name_ar ?? "",
        companyEn: doc.data.seller.name_en, endDate: doc.data.endDate, link: `${env.appUrl()}/p/${doc.raw.public_token}`,
      });
      await sendEmail({ to, ...mail, attachments: [{ filename: pdfFileName("invoice", doc.data.number), content: pdf }] });
      await admin.rpc("mark_document_sent", { p_kind: "invoice", p_id: row.invoice_id });
      report.recurring_sent++;
      emailsLeft--;
    } catch (e) {
      report.errors.push(`recurring email ${row.invoice_id}: ${(e as Error).message}`);
    }
  }

  // 3) تذكيرات الدفع
  const due = await admin.rpc("due_payment_reminders");
  if (due.error) report.errors.push(`reminders: ${due.error.message}`);
  const reminders = (due.data ?? []) as { invoice_id: string; kind: "before" | "due" | "after"; offset_days: number; email: string }[];
  if (reminders.length) {
    const { data: s } = await admin.from("company_settings").select("*").single<CompanySettings>();
    for (const r of reminders) {
      if (emailsLeft <= 0) break;
      const { data: inv } = await admin.from("invoices")
        .select("number,balance,due_date,public_token,customer:customers(name_ar,name_en)").eq("id", r.invoice_id).single();
      if (!inv) continue;
      const customer = inv.customer as unknown as { name_ar: string; name_en: string | null };
      try {
        const mail = reminderEmail({
          kind: r.kind, days: r.offset_days, number: inv.number, balance: Number(inv.balance), dueDate: inv.due_date,
          customerAr: customer.name_ar, customerEn: customer.name_en, company: s!.name_ar, companyEn: s!.name_en,
          link: `${env.appUrl()}/p/${inv.public_token}`, iban: s!.iban,
        });
        await sendEmail({ to: r.email, ...mail });
        // يُسجَّل بعد نجاح الإرسال فقط، والقيد الفريد يمنع التكرار
        await admin.from("payment_reminders").insert({ invoice_id: r.invoice_id, kind: r.kind, offset_days: r.offset_days, sent_to: r.email });
        report.reminders_sent++;
        emailsLeft--;
      } catch (e) {
        report.errors.push(`reminder ${inv.number}: ${(e as Error).message}`);
      }
    }
  }

  if (report.errors.length) console.error("[cron]", report.errors);
  return Response.json(report);
}
