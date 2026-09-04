"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { PaginatedResponse } from "@/lib/erp-types";

export function PaginationControls({
  meta,
  page,
  onPageChange,
}: {
  meta?: PaginatedResponse<unknown>["meta"];
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-black/5 px-4 py-3 dark:border-white/[0.08]">
      <p className="text-xs text-muted-foreground">
        {meta.total.toLocaleString("id-ID")} data
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="size-8 rounded-full shadow-none"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <CaretLeft className="size-3.5" weight="light" />
        </Button>
        <span className="min-w-16 text-center text-xs text-muted-foreground tabular-nums">
          {meta.page} / {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="size-8 rounded-full shadow-none"
          disabled={page >= meta.totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          <CaretRight className="size-3.5" weight="light" />
        </Button>
      </div>
    </div>
  );
}