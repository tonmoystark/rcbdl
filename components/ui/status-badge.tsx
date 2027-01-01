import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MinusCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";

const statusStyles: Record<string, { className: string; Icon: LucideIcon }> = {
  ACTIVE: { className: "bg-primary-soft text-primary", Icon: CheckCircle2 },
  AVAILABLE: { className: "bg-primary-soft text-primary", Icon: CheckCircle2 },
  PENDING: { className: "bg-due-soon-soft text-due-soon", Icon: Clock3 },
  APPROVED: { className: "bg-primary-soft text-primary", Icon: CheckCircle2 },
  ISSUED: { className: "bg-due-soon-soft text-due-soon", Icon: Clock3 },
  RETURNED: { className: "bg-neutral-soft text-neutral", Icon: RotateCcw },
  OVERDUE: { className: "bg-overdue-soft text-overdue", Icon: AlertTriangle },
  REJECTED: { className: "bg-overdue-soft text-overdue", Icon: XCircle },
  CANCELLED: { className: "bg-neutral-soft text-neutral", Icon: MinusCircle },
  EXPIRED: { className: "bg-neutral-soft text-neutral", Icon: Clock3 },
  LOST: { className: "bg-overdue-soft text-overdue", Icon: AlertTriangle },
  DAMAGED: { className: "bg-overdue-soft text-overdue", Icon: AlertTriangle },
  UNPAID: { className: "bg-overdue-soft text-overdue", Icon: AlertTriangle },
  PAID: { className: "bg-primary-soft text-primary", Icon: CheckCircle2 },
  WAIVED: { className: "bg-neutral-soft text-neutral", Icon: MinusCircle },
  SUSPENDED: { className: "bg-overdue-soft text-overdue", Icon: XCircle },
  GRADUATED: { className: "bg-graduated-soft text-graduated", Icon: GraduationCap },
  RESERVED: { className: "bg-due-soon-soft text-due-soon", Icon: Clock3 },
  FULFILLED: { className: "bg-primary-soft text-primary", Icon: CheckCircle2 },
};

export function StatusBadge({ status }: { status: string }) {
  const style = statusStyles[status] ?? {
    className: "bg-neutral-soft text-neutral",
    Icon: MinusCircle,
  };
  const Icon = style.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}>
      <Icon aria-hidden="true" size={13} />
      {status.replaceAll("_", " ")}
    </span>
  );
}
