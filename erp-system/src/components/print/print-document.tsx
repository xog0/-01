import { getCompany } from "@/lib/company";
import { PrintButton } from "@/components/print/print-button";

type Meta = { label: string; value: string; ltr?: boolean };

/**
 * An A4 document: company header, title and number, details grid,
 * body (the lines and totals) and a footer. Toolbar is hidden when printing.
 */
export function PrintDocument({
  title,
  number,
  meta,
  backHref,
  children,
  footer,
}: {
  title: string;
  number: string;
  meta: Meta[];
  backHref: string;
  children: React.ReactNode;
  footer?: string;
}) {
  const company = getCompany();

  return (
    <div className="min-h-full w-full bg-muted print:bg-white">
      <div className="no-print mx-auto flex max-w-[210mm] items-center justify-between gap-3 px-4 py-4">
        <a href={backHref} className="text-sm text-muted-foreground hover:underline">
          ← رجوع
        </a>
        <PrintButton />
      </div>

      <article className="print-sheet mx-auto mb-8 flex min-h-[297mm] max-w-[210mm] flex-col bg-white p-[14mm] text-[13px] text-neutral-900 shadow-sm print:m-0 print:min-h-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
          <div>
            <p className="text-xl font-bold">{company.name}</p>
            {company.address && <p className="text-neutral-600">{company.address}</p>}
            {company.phone && (
              <p className="text-neutral-600">
                هاتف: <bdi dir="ltr">{company.phone}</bdi>
              </p>
            )}
            {company.taxNumber && (
              <p className="text-neutral-600">
                الرقم الضريبي: <bdi dir="ltr">{company.taxNumber}</bdi>
              </p>
            )}
          </div>
          <div className="text-end">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="font-mono text-base">
              <bdi>{number}</bdi>
            </p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-2 py-4">
          {meta.map((m) => (
            <div key={m.label} className="flex gap-2">
              <dt className="text-neutral-500">{m.label}:</dt>
              <dd className="font-medium">{m.ltr ? <bdi dir="ltr">{m.value}</bdi> : m.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex-1">{children}</div>

        {footer && <footer className="mt-8 border-t pt-3 text-center text-neutral-500">{footer}</footer>}
      </article>
    </div>
  );
}

/** The lines table used by printed documents. */
export function PrintLines({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="bg-neutral-100">
          {headers.map((h) => (
            <th key={h} className="border border-neutral-300 px-2 py-1.5 text-start font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="break-inside-avoid">
            {row.map((cell, j) => (
              <td key={j} className="border border-neutral-300 px-2 py-1.5 tabular-nums">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrintTotals({ rows }: { rows: { label: string; value: string; strong?: boolean }[] }) {
  return (
    <dl className="ms-auto mt-4 w-72">
      {rows.map((r) => (
        <div
          key={r.label}
          className={r.strong ? "flex justify-between border-t-2 border-neutral-900 py-1.5 text-base font-bold" : "flex justify-between py-1"}
        >
          <dt>{r.label}</dt>
          <dd className="tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
