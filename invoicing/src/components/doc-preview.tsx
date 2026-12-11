/** معاينة المستند بنفس قالب PDF */
export function DocPreview({ kind, id }: { kind: "quote" | "invoice" | "credit_note"; id: string }) {
  return (
    <div className="card overflow-hidden bg-slate-100 p-2 md:p-4">
      <iframe src={`/api/documents/${kind}/${id}/html`} title="معاينة المستند"
        className="mx-auto block h-[1150px] w-full max-w-[820px] rounded bg-white shadow" />
    </div>
  );
}

export function AuditInfo({ createdBy, createdAt, updatedBy, updatedAt }: {
  createdBy?: string | null; createdAt: string; updatedBy?: string | null; updatedAt?: string | null;
}) {
  const f = (d: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
  return (
    <p className="mt-4 text-xs text-slate-500">
      أنشأه {createdBy ?? "—"} في {f(createdAt)}
      {updatedAt && updatedBy && updatedAt !== createdAt && <> · آخر تعديل بواسطة {updatedBy} في {f(updatedAt)}</>}
    </p>
  );
}
