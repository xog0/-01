import { createClient } from "@/lib/supabase/server";
import { isDocKind, loadDocument, pdfFileName } from "@/lib/pdf/load";
import { renderDocumentHtml } from "@/lib/pdf/template";
import { htmlToPdf } from "@/lib/pdf/render";
import { storePdf } from "@/lib/pdf/store";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!isDocKind(kind)) return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("غير مصرح", { status: 401 });
  if (!rateLimit(`pdf:${user.id}`, 30, 60_000)) return new Response("طلبات كثيرة، حاول بعد دقيقة", { status: 429 });

  const doc = await loadDocument(supabase, kind, { id });
  if (!doc) return new Response("غير موجود", { status: 404 });

  const pdf = await htmlToPdf(await renderDocumentHtml(doc.data, { mode: "pdf" }));
  // نسخة محفوظة للمستندات الصادرة فقط (المسودات تتغير)
  if (!doc.data.isDraft && doc.data.number) await storePdf(kind, id, doc.data.number, pdf);

  const name = pdfFileName(kind, doc.data.number);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
