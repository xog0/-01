import { findPublicDocument } from "@/lib/public-doc";
import { renderDocumentHtml } from "@/lib/pdf/template";
import { htmlToPdf } from "@/lib/pdf/render";
import { pdfFileName } from "@/lib/pdf/load";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`pubpdf:${clientIp(req.headers)}`, 10, 60_000)) return new Response("Too many requests", { status: 429 });
  const { token } = await params;
  const doc = await findPublicDocument(token);
  if (!doc) return new Response("Not found", { status: 404 });

  // يُولَّد حديثًا ليعكس المدفوع والمتبقي الحالي (محتوى الفاتورة نفسه ثابت منذ الإصدار)
  const pdf = await htmlToPdf(await renderDocumentHtml(doc.data, { mode: "pdf" }));

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(doc.kind, doc.data.number)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
