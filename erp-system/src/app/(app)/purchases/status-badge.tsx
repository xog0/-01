import { Badge } from "@/components/ui/badge";

const STATUS = {
  OPEN: { label: "مفتوح", className: "bg-amber-500 text-white" },
  RECEIVED: { label: "مُستلَم", className: "bg-success text-white" },
  CANCELLED: { label: "ملغي", className: "" },
} as const;

export function PurchaseStatusBadge({ status }: { status: keyof typeof STATUS }) {
  const { label, className } = STATUS[status];
  return status === "CANCELLED" ? <Badge variant="secondary">{label}</Badge> : <Badge className={className}>{label}</Badge>;
}

export const STATUS_LABELS = { OPEN: STATUS.OPEN.label, RECEIVED: STATUS.RECEIVED.label, CANCELLED: STATUS.CANCELLED.label };
