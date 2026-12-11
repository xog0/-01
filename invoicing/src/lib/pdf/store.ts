import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DocKind } from "@/lib/types";

const TABLE: Record<DocKind, string> = { quote: "quotes", invoice: "invoices", credit_note: "credit_notes" };

/** يحفظ نسخة من ملف PDF في Supabase Storage ويحدّث مساره في المستند */
export async function storePdf(kind: DocKind, id: string, number: string, pdf: Buffer) {
  const admin = createAdminClient();
  const year = number.split("-")[1] ?? "other";
  const path = `${kind}/${year}/${number}.pdf`;
  const { error } = await admin.storage.from("documents").upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (error) {
    console.error("[pdf] storage upload failed", error.message);
    return null;
  }
  await admin.from(TABLE[kind]).update({ pdf_path: path }).eq("id", id);
  return path;
}
