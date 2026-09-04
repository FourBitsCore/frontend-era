"use client";

import { STATUS_STYLES, STATUS_LABELS } from "@/lib/erp-types";

export function StatusBadge({ status }: { status: string }) {
  const classes = STATUS_STYLES[status] ?? "bg-muted text-muted-foreground";
  const label = STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${classes}`}
    >
      {label}
    </span>
  );
}