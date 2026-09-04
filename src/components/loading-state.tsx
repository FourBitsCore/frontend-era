"use client";

import { SpinnerGap } from "@phosphor-icons/react";

export function LoadingState({ label = "Memuat data…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <SpinnerGap className="size-5 animate-spin text-muted-foreground" weight="light" />
      <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

export function EmptyState({
  icon,
  title = "Tidak ada data",
  description = "Belum ada data yang ditampilkan.",
  action,
}: {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      {icon ? (
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground">
          {icon}
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="max-w-xs text-xs text-muted-foreground">{description}</p>
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  const widths = ["92%", "84%", "96%", "78%", "88%"];
  return (
    <div className="flex flex-col gap-2 py-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-11 animate-pulse rounded-lg bg-muted/60"
          style={{ width: widths[i % widths.length] }}
        />
      ))}
    </div>
  );
}