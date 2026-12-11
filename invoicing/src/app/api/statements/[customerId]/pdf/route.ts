import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadStatement, statementRange } from "@/lib/statement";
import { logoDataUrl } from "@/lib/pdf/load";
import { renderStatementHtml } from "@/lib/pdf/template";
import { htmlToPdf } from "@/lib/pdf/render";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request, { params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const url = new URL(req.url);
  const { from, to } = statementRange({ from: url.searchParams.get("from") ?? undefined, to: url.searchParams.get("to") ?? undefined });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("غير مصرح", { status: 401 });
  if (!rateLimit(`pdf:${user.id}`, 30, 60_000)) return new Response("طلبات كثيرة", { status: 429 });

  const st = await loadStatement(supabase, customerId, from, to); // RLS
  if (!st) return new Response("غير موجود", { status: 404 });
  const html = await renderStatementHtml({ ...st, from, to, logoDataUrl: await logoDataUrl(supabase, st.seller.logo_path) }, { mode: "pdf" });
  const pdf = await htmlToPdf(html);

  const name = `statement-${customerId.slice(0, 8)}-${from}_${to}.pdf`;
  await createAdminClient().storage.from("documents")
    .upload(`statements/${customerId}/${user.id}/${from}_${to}.pdf`, pdf, { contentType: "application/pdf", upsert: true });

  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
}
