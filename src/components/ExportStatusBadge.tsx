"use client";

import type { ExportStatus } from "@/types";

const styles: Record<
  ExportStatus,
  { badge: string; dot: string; label: string }
> = {
  pending: {
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
    label: "Pending",
  },
  processing: {
    badge: "bg-sky-50 text-sky-800 ring-sky-200",
    dot: "bg-sky-500 animate-pulse",
    label: "Processing",
  },
  completed: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
    label: "Completed",
  },
  failed: {
    badge: "bg-rose-50 text-rose-800 ring-rose-200",
    dot: "bg-rose-500",
    label: "Failed",
  },
};

export function ExportStatusBadge({ status }: { status: ExportStatus }) {
  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${s.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function ExportProgress({
  processed,
  total,
  status,
}: {
  processed: number;
  total: number;
  status: ExportStatus;
}) {
  const pct = total > 0 ? Math.round((processed / total) * 100) : 0;
  const barColor =
    status === "failed"
      ? "bg-rose-500"
      : status === "completed"
        ? "bg-emerald-500"
        : "bg-sky-500";

  return (
    <div className="mt-2 space-y-1">
      <div className="flex justify-between text-xs text-slate-500">
        <span>
          {processed} of {total} files
        </span>
        <span>{total > 0 ? `${pct}%` : "—"}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
