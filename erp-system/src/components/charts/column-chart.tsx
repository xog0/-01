"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

export type ColumnPoint = {
  key: string;
  /** Short axis label, e.g. "29/12". */
  label: string;
  /** Full label for the tooltip and table, e.g. "29 ديسمبر 2026". */
  fullLabel: string;
  value: number;
  /** Already formatted value, e.g. "6,685.00". */
  valueText: string;
  /** Secondary line in the tooltip, e.g. "3 فواتير". */
  detail?: string;
};

const HEIGHT = 240;
const MARGIN = { top: 16, right: 8, bottom: 28, left: 52 };
const MAX_BAR = 24;
const RADIUS = 4;

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** A round axis maximum (1, 2, 2.5 or 5 × 10ⁿ) at or above `max`. */
function niceMax(max: number) {
  if (max <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * exp >= max) return step * exp;
  return 10 * exp;
}

/** Column with a 4px rounded top, square at the baseline. */
function columnPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(RADIUS, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * Single-series column chart: one color, hairline grid, hover/focus tooltip
 * on each column, and a table view so no value depends on hovering.
 * Time runs left to right.
 */
export function ColumnChart({ points, title }: { points: ColumnPoint[]; title: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const top = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const band = plotW / Math.max(1, points.length);
  const barW = Math.min(MAX_BAR, band * 0.7);
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.floor(plotW / 44)));
  const y = (v: number) => MARGIN.top + plotH - (v / top) * plotH;
  const activePoint = active === null ? null : points[active];

  return (
    <div className="flex flex-col gap-3">
      <div ref={wrapRef} className="relative" dir="ltr">
        <svg width={width} height={HEIGHT} role="img" aria-label={title} className="block overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
              <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px]">
                {compact.format(t)}
              </text>
            </g>
          ))}

          {points.map((p, i) => {
            const cx = MARGIN.left + band * i + band / 2;
            const h = (p.value / top) * plotH;
            return (
              <g key={p.key}>
                {h > 0 && (
                  <path
                    d={columnPath(cx - barW / 2, y(p.value), barW, h)}
                    className="fill-chart-1 transition-opacity"
                    opacity={active === null || active === i ? 1 : 0.55}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text x={cx} y={HEIGHT - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    {p.label}
                  </text>
                )}
                {/* Hit target: the whole band, bigger than the painted column. */}
                <rect
                  x={MARGIN.left + band * i}
                  y={MARGIN.top}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${p.fullLabel}: ${p.valueText}`}
                  className="cursor-default outline-none focus-visible:stroke-ring"
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            );
          })}
        </svg>

        {activePoint && active !== null && (
          <div
            role="tooltip"
            dir="rtl"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border bg-popover px-3 py-2 text-xs shadow-md"
            style={{
              left: Math.min(Math.max(MARGIN.left + band * active + band / 2, 70), width - 70),
              top: Math.max(y(activePoint.value) - 8, 40),
            }}
          >
            <p className="text-sm font-semibold text-popover-foreground">{activePoint.valueText}</p>
            <p className="text-muted-foreground">{activePoint.fullLabel}</p>
            {activePoint.detail && <p className="text-muted-foreground">{activePoint.detail}</p>}
          </div>
        )}
      </div>

      <div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
          {showTable ? "إخفاء الجدول" : "عرض البيانات كجدول"}
        </Button>
        {showTable && (
          <table className="mt-2 w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1 text-start font-medium">الفترة</th>
                <th className="py-1 text-start font-medium">المبيعات</th>
                <th className="py-1 text-start font-medium">التفاصيل</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.key} className="border-b last:border-0">
                  <td className="py-1">{p.fullLabel}</td>
                  <td className="py-1 tabular-nums">{p.valueText}</td>
                  <td className="py-1 text-muted-foreground">{p.detail ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
