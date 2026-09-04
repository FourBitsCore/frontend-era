"use client";

import { useState } from "react";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type UnitRow = {
  id: string;
  code: string;
  name: string;
  decimalPlaces: number;
};

export default function UnitsClient() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<UnitRow>({
    path: "/units",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      sort: "code:asc",
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Unit"
        description="Satuan ukuran global (UOM) untuk produk dan varian. Dikelola sistem master data."
      />

      <div className="flex flex-col gap-4">
        <div className="sm:w-72">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode atau nama…"
            className="h-9 text-sm"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Desimal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={3}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={3}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data unit.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3}>
                    <EmptyState
                      title="Belum ada unit"
                      description="Unit satuan pengukuran produk."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                  >
                    <TableCell className="font-mono text-xs font-medium tabular-nums">
                      {row.code}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs tabular-nums">{row.decimalPlaces}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}