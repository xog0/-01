import { createClient } from "@/lib/supabase/server";
import { isDocKind, loadDocument } from "@/lib/pdf/load";
import { renderDocumentHtml } from "@/lib/pdf/template";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!isDocKind(kind)) return new Response("Not found", { status: 404 });
  const supabase = await createClient(); // RLS: المندوب يصل لمستنداته فقط
  const doc = await loadDocument(supabase, kind, { id });
  if (!doc) return new Response("غير موجود", { status: 404 });
  const html = await renderDocumentHtml(doc.data, { mode: "screen" });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:",
    },
  });
}
