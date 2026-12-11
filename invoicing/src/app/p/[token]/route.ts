import { findPublicDocument } from "@/lib/public-doc";
import { renderDocumentHtml, esc } from "@/lib/pdf/template";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const notFound = () => new Response(
  `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>غير متاح</title><body style="font-family:sans-serif;text-align:center;padding:60px">الرابط غير صالح أو تم إبطاله.<br><span dir="ltr">This link is invalid or has been revoked.</span></body></html>`,
  { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`pub:${clientIp(req.headers)}`, 60, 60_000)) return new Response("Too many requests", { status: 429 });
  const { token } = await params;
  const doc = await findPublicDocument(token);
  if (!doc) return notFound();

  const bar = `<div class="bar"><span>${esc(doc.data.seller.name_ar)}</span><a href="/p/${esc(token)}/pdf">تحميل PDF · Download</a></div>`;
  const html = await renderDocumentHtml(doc.data, { mode: "screen", topBar: bar });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; frame-ancestors 'none'",
    },
  });
}
