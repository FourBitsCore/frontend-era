"use client";

import { useState } from "react";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatQuantity } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type StockRow = {
  id: string;
  warehouseId: string;
  warehouse: { code: string; name: string };
  variantId: string;
  variant: {
    sku: string;
    variantName: string;
    product: { code: string; name: string };
  };
  quantity: string;
  reservedQuantity: string;
  batchId: string | null;
  batch: { code: string; name: string } | null;
};

export default function StockClient() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canRead = hasPermission("stock:read");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [warehouseId, setWarehouseId] = useState<string>("");

  const { rows, meta, isPending, error, refetch } = usePaginatedList<StockRow>({
    path: "/stock-balances",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      warehouseId: warehouseId || undefined,
      sort: "quantity:desc",
    },
    enabled: canRead,
  });

  

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Inventori"
        title="Stok"
        description={
          canRead
            ? "Saldo stok per gudang dan varian. Menampilkan available, reserved, dan total."
            : "Anda tidak memiliki izin untuk melihat stok."
        }
      />

      {!canRead ? (
        <div className="rounded-2xl border border-black/5 bg-card px-6 py-12 text-center dark:border-white/[0.08]">
          <p className="text-muted-foreground">Tidak memiliki akses untuk melihat modul ini.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari SKU, nama produk, atau gudang…"
                className="h-9 text-sm"
              />
            </div>
            <div className="w-full sm:w-64">
              <Select
                value={warehouseId || "__all"}
                onValueChange={(v) => {
                  setWarehouseId(v === "__all" ? "" : v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="Semua gudang" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Semua gudang</SelectItem>
                  {/* Warehouse options would be fetched here */}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Gudang</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">SKU / Varian</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Produk</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide text-right">Tersedia</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide text-right">Reserved</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide text-right">Total</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Batch</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending ? (
                  <TableRow>
                    <TableCell colSpan={7}><SkeletonRows count={4} /></TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                        <span>Gagal memuat data stok.</span>
                        <Button size="sm" variant="outline" onClick={() => refetch()}>
                          Muat ulang
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <EmptyState title="Tidak ada data stok" description="Belum ada saldo stok untuk perusahaan ini." />
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="transition-colors duration-200 hover:bg-muted/40"
                    >
                      <TableCell className="text-sm font-medium">{row.warehouse.name}</TableCell>
                      <TableCell className="max-w-48 truncate">
                        <div className="font-mono text-xs font-medium">{row.variant.sku}</div>
                        <div className="text-xs text-muted-foreground">{row.variant.variantName}</div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-48">
                        {row.variant.product.name}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {formatQuantity(row.quantity)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatQuantity(row.reservedQuantity)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        {formatQuantity(Number(row.quantity) + Number(row.reservedQuantity))}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.batch?.code ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <PaginationControls meta={meta} page={page} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}