"use client";

import { SpinnerGap, WarningOctagon } from "@phosphor-icons/react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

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
export function LoadError({
  title = "Gagal memuat data",
  description = "Terjadi kesalahan saat mengambil data dari server.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Alert variant="destructive" className={className ?? "p-3"}>
      <WarningOctagon className="size-5" weight="fill" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{description}</span>
          {onRetry ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-fit rounded-lg border-red-200 bg-white/60 text-red-600 hover:bg-white dark:border-red-500/30 dark:bg-transparent dark:text-red-400"
              onClick={onRetry}
            >
              Muat ulang
            </Button>
          ) : null}
        </div>
      </AlertDescription>
    </Alert>
  );
}
