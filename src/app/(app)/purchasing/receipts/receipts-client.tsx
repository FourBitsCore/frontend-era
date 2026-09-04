"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Eye, PaperPlaneTilt, Prohibit } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ReceiptFormDialog from "./receipt-form";
import ReceiptDetail from "./receipt-detail";

type ReceiptRow = {
  id: string;
  receiptNumber: string;
  purchaseOrder: { id: string; orderNumber: string } | null;
  warehouse: { id: string; name: string } | null;
  receiptDate: string;
  status: string;
  itemCount: number;
  createdAt: string;
};

export default function ReceiptsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("goods_receipts:create");
  const canPost = hasPermission("goods_receipts:post");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState<string>("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailRow, setDetailRow] = useState<ReceiptRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<{ type: string; row: ReceiptRow } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<ReceiptRow>({
    path: "/goods-receipts",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/goods-receipts"]) });
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-orders"]) });
  }

  const transitionMut = useMutation({
    mutationFn: ({ path, key }: { path: string; key?: string }) =>
      api.post(path, undefined, key ? { idempotencyKey: key } : undefined),
    onSuccess: (_, { path }) => {
      const type = path.split("/").pop();
      const labels: Record<string, string> = {
        post: "Goods Receipt diposting, stok bertambah",
        cancel: "Goods Receipt dibatalkan",
      };
      toast.success(labels[type ?? ""] ?? "Status diperbarui");
      invalidate();
      setConfirmOpen(false);
      setDetailOpen(false);
      setConfirmTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  const confirmMeta = (() => {
    const row = confirmTarget?.row;
    switch (confirmTarget?.type) {
      case "post":
        return { title: "Post Goods Receipt", desc: `Post "${row?.receiptNumber}"? Stok akan bertambah.`, label: "Post", destructive: false };
      default:
        return { title: "Batalkan Receipt", desc: `Batalkan "${row?.receiptNumber}"?`, label: "Batalkan", destructive: true };
    }
  })();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Pembelian"
        title="Goods Receipt"
        description="Penerimaan barang dari pemasok. Posted receipt menambah stok dan tidak dapat diedit."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={() => setDialogOpen(true)}
            >
              Tambah receipt
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nomor receipt…" className="h-9 text-sm" />
          </div>
          <div className="w-full sm:w-48">
            <Select value={status || "__all"} onValueChange={(v) => { setStatus(v === "__all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Semua status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="posted">Posted</SelectItem>
                <SelectItem value="cancelled">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">PO</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Gudang</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-center text-[11px] uppercase tracking-wide">Item</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data receipt.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={7}><EmptyState title="Belum ada receipt" description="Buat Goods Receipt dari PO yang disetujui." /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium tabular-nums">{row.receiptNumber}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{row.purchaseOrder?.orderNumber ?? "—"}</TableCell>
                    <TableCell className="max-w-40 truncate text-sm font-medium">{row.warehouse?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(row.receiptDate)}</TableCell>
                    <TableCell className="text-center text-xs tabular-nums">{row.itemCount}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => { setDetailRow(row); setDetailOpen(true); }} className="gap-2">
                            <Eye className="size-3.5" weight="light" /> Detail
                          </DropdownMenuItem>
                          {row.status === "draft" && canPost ? (
                            <DropdownMenuItem onSelect={() => { setConfirmTarget({ type: "post", row }); setConfirmOpen(true); }} className="gap-2">
                              <PaperPlaneTilt className="size-3.5" weight="light" /> Post
                            </DropdownMenuItem>
                          ) : null}
                          {row.status === "draft" ? (
                            <DropdownMenuItem onSelect={() => { setConfirmTarget({ type: "cancel", row }); setConfirmOpen(true); }} className="gap-2 text-destructive focus:text-destructive">
                              <Prohibit className="size-3.5" weight="light" /> Batalkan
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>

      <ReceiptFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={invalidate} />

      {detailRow ? <ReceiptDetail open={detailOpen} onOpenChange={setDetailOpen} id={detailRow.id} /> : null}

      {confirmTarget ? (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={confirmMeta.title}
          description={confirmMeta.desc}
          confirmLabel={confirmMeta.label}
          onConfirm={() =>
            transitionMut.mutate({
              path: `/goods-receipts/${confirmTarget.row.id}/${confirmTarget.type}`,
              ...(confirmTarget.type === "post" ? { key: crypto.randomUUID() } : {}),
            })
          }
          loading={transitionMut.isPending}
          variant={confirmMeta.destructive ? "destructive" : "default"}
        />
      ) : null}
    </div>
  );
}
