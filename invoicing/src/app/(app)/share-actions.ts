"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError } from "@/lib/errors";
import { env } from "@/lib/env";
import { documentEmail, sendEmail } from "@/lib/email";
import { loadDocument, pdfFileName } from "@/lib/pdf/load";
import { renderDocumentHtml } from "@/lib/pdf/template";
import { htmlToPdf } from "@/lib/pdf/render";
import { storePdf } from "@/lib/pdf/store";
import { rateLimit } from "@/lib/rate-limit";

const kindSchema = z.enum(["quote", "invoice", "credit_note"]);
const PATH = { quote: "/quotes", invoice: "/invoices", credit_note: "/credit-notes" } as const;

const emailSchema = z.object({
  kind: kindSchema,
  id: z.string().uuid(),
  to: z.email("البريد الإلكتروني غير صحيح"),
  message: z.string().max(2000).optional(),
});

export type ShareState = { ok?: string; error?: string } | null;

/** إرسال المستند بالبريد مع PDF مرفق ورابط للعرض */
export async function emailDocument(_prev: ShareState, formData: FormData): Promise<ShareState> {
  const { supabase, user } = await requireUser();
  const parsed = emailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { kind, id, to, message } = parsed.data;
  if (!rateLimit(`email:${user.id}`, 20, 60 * 60_000)) return { error: "تجاوزت حد الإرسال (20 رسالة في الساعة)" };

  const doc = await loadDocument(supabase, kind, { id }); // RLS
  if (!doc) return { error: "المستند غير موجود" };
  if (doc.data.isDraft) return { error: "أصدر الفاتورة أولًا قبل إرسالها" };

  try {
    const pdf = await htmlToPdf(await renderDocumentHtml(doc.data, { mode: "pdf" }));
    await storePdf(kind, id, doc.data.number!, pdf);
    const mail = documentEmail({
      kind, invoiceType: doc.data.invoiceType, number: doc.data.number!, total: doc.data.totals.total,
      customerAr: doc.data.buyer.name_ar ?? "", customerEn: doc.data.buyer.name_en,
      company: doc.data.seller.name_ar ?? "", companyEn: doc.data.seller.name_en,
      endDate: doc.data.endDate, link: `${env.appUrl()}/p/${doc.raw.public_token}`, message,
    });
    await sendEmail({ to, ...mail, attachments: [{ filename: pdfFileName(kind, doc.data.number), content: pdf }] });
  } catch (e) {
    console.error("[email]", e);
    return { error: "تعذّر إرسال البريد. تحقق من إعدادات Resend." };
  }
  await supabase.rpc("mark_document_sent", { p_kind: kind, p_id: id });
  revalidatePath(`${PATH[kind]}/${id}`);
  return { ok: `تم الإرسال إلى ${to}` };
}

/** يُستدعى عند فتح واتساب: يَسِم المستند كمُرسل */
export async function markShared(kind: string, id: string) {
  const { supabase } = await requireUser();
  const k = kindSchema.parse(kind);
  await supabase.rpc("mark_document_sent", { p_kind: k, p_id: z.string().uuid().parse(id) });
  revalidatePath(`${PATH[k]}/${id}`);
}

/** إبطال الرابط العام الحالي وتوليد رابط جديد */
export async function revokePublicLink(_prev: ShareState, formData: FormData): Promise<ShareState> {
  const { supabase } = await requireUser();
  const kind = kindSchema.parse(formData.get("kind"));
  const id = z.string().uuid().parse(formData.get("id"));
  const { error } = await supabase.rpc("regenerate_public_token", { p_kind: kind, p_id: id });
  if (error) return { error: dbError(error) };
  revalidatePath(`${PATH[kind]}/${id}`);
  return { ok: "تم إبطال الرابط القديم وتوليد رابط جديد" };
}
