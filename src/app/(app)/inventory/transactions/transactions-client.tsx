"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatQuantity, formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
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
import AdjustmentFormDialog from "./adjustment-form";

type TransactionRow = {
  id: string;
  type: string;
  warehouse: { code: string; name: string };
  variant: { sku: string; variantName: string; product: { name: string } };
  quantity: string;
  transactionDate: string;
  notes: string | null;
  createdAt: string;
};

export default function TransactionsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canRead = hasPermission("stock:read");
  const canAdjust = hasPermission("stock_adjustments:create");

  const [page, setPage] = useState(1);
  const [type, setType] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<TransactionRow>({
    path: "/stock-transactions",
    params: {
      page,
      limit: 20,
      type: type || undefined,
      sort: "createdAt:desc",
    },
    enabled: canRead,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Inventori"
        title="Transaksi Stok"
        description={canRead ? "Riwayat pergerakan stok (immutable)." : "Anda tidak memiliki izin."}
        actions={
          canAdjust ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Catat Penyesuaian
            </Button>
          ) : null
        }
      />

      {!canRead ? (
        <div className="rounded-2xl border border-black/5 bg-card px-6 py-12 text-center dark:border-white/[0.08]">
          <p className="text-muted-foreground">Tidak memiliki akses.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:w-64">
              <Select value={type || "__all"} onValueChange={(v) => { setType(v === "__all" ? "" : v); setPage(1); }}>
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="Semua tipe transaksi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Semua tipe</SelectItem>
                  <SelectItem value="purchase">Pembelian</SelectItem>
                  <SelectItem value="sale">Penjualan</SelectItem>
                  <SelectItem value="transfer_in">Transfer Masuk</SelectItem>
                  <SelectItem value="transfer_out">Transfer Keluar</SelectItem>
                  <SelectItem value="adjustment">Penyesuaian (Adjustment)</SelectItem>
                  <SelectItem value="production_in">Produksi Masuk</SelectItem>
                  <SelectItem value="production_out">Produksi Keluar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Waktu</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Tipe</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Gudang</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide text-right">Kuantitas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending ? (
                  <TableRow><TableCell colSpan={5}><SkeletonRows count={4} /></TableCell></TableRow>
                ) : error ? (
                  <TableRow><TableCell colSpan={5}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
                ) : rows.length === 0 ? (
                  <TableRow><TableCell colSpan={5}><EmptyState title="Tidak ada transaksi" /></TableCell></TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                      <TableCell className="text-xs">{formatDateTime(row.createdAt)}</TableCell>
                      <TableCell className="text-xs uppercase font-semibold text-muted-foreground">{row.type.replace('_',' ')}</TableCell>
                      <TableCell className="text-sm">{row.warehouse.name}</TableCell>
                      <TableCell className="max-w-48 truncate text-xs"><span className="font-mono font-medium">{row.variant.sku}</span><br /><span className="text-muted-foreground">{row.variant.variantName}</span></TableCell>
                      <TableCell className={`text-right tabular-nums font-medium ${Number(row.quantity) > 0 ? "text-green-600" : "text-red-600"}`}>
                        {Number(row.quantity) > 0 ? "+" : ""}{formatQuantity(row.quantity)}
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

      {dialogOpen && (
        <AdjustmentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["company", "stock-transactions"] });
        }} />
      )}
    </div>
  );
}