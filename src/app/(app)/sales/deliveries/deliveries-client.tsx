"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCircle,
  DotsThreeVertical,
  Eye,
  PaperPlaneTilt,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate, formatQuantity } from "@/lib/format";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DeliveryFormDialog from "./delivery-form";

type DeliveryRow = {
  id: string;
  deliveryNumber: string;
  salesOrder: { id: string; orderNumber: string } | null;
  warehouse: { id: string; code: string; name: string } | null;
  deliveryDate: string;
  status: string;
  itemCount?: number;
};

type DeliveryItem = {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  batch: { id: string; batchNumber: string } | null;
  serial: { id: string; serialNumber: string } | null;
};

type DeliveryDetail = {
  id: string;
  deliveryNumber: string;
  salesOrder: { orderNumber: string } | null;
  warehouse: { code: string; name: string } | null;
  deliveryDate: string;
  notes: string | null;
  status: string;
  items: DeliveryItem[];
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "packed", label: "Dikemas" },
  { value: "shipped", label: "Dikirim" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function DeliveriesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("deliveries:create");
  const canShip = hasPermission("deliveries:ship");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);

  const [detail, setDetail] = useState<DeliveryDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [transition, setTransition] = useState<{
    type: "pack" | "ship" | "complete" | "cancel";
    target: DeliveryRow;
  } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<DeliveryRow>({
    path: "/deliveries",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/deliveries"]) });
  }

  const detailMut = useMutation({
    mutationFn: (id: string) => api.get<DeliveryDetail>(`/deliveries/${id}`),
    onSuccess: (data) => {
      setDetail(data);
      setDetailOpen(true);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memuat detail");
    },
  });

  const transitionMut = useMutation({
    mutationFn: ({ type, id }: { type: "pack" | "ship" | "complete" | "cancel"; id: string }) =>
      api.post(`/deliveries/${id}/${type}`),
    onSuccess: () => {
      toast.success("Status pengiriman diperbarui");
      invalidate();
      setTransition(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  const transitionConfig: Record<
    string,
    { title: string; desc: string; label: string }
  > = {
    pack: {
      title: "Kemas pengiriman",
      desc: "Tandai pengiriman ini sebagai sudah dikemas?",
      label: "Kemas",
    },
    ship: {
      title: "Kirim pengiriman",
      desc: "Kirim pengiriman? Stok akan keluar dari gudang.",
      label: "Kirim",
    },
    complete: {
      title: "Selesaikan pengiriman",
      desc: "Tandai pengiriman sebagai selesai?",
      label: "Selesaikan",
    },
    cancel: {
      title: "Batalkan pengiriman",
      desc: "Batalkan pengiriman ini? Tindakan ini tidak dapat dibatalkan.",
      label: "Batalkan",
    },
  };

  function openCreate() {
    setDialogOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Penjualan"
        title="Pengiriman"
        description="Pengiriman barang untuk sales order yang dikonfirmasi."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Buat pengiriman
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nomor pengiriman atau sales order…"
              className="h-9 text-sm"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={status || "__all"}
              onValueChange={(v) => {
                setStatus(v === "__all" ? "" : v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Semua status</SelectItem>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Sales Order</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Gudang</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Item</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data pengiriman.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState
                      title="Belum ada pengiriman"
                      description="Buat pengiriman untuk mengirim barang ke pelanggan."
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
                      {row.deliveryNumber}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {row.salesOrder?.orderNumber ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-xs">
                      {row.warehouse?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.deliveryDate)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {row.itemCount?.toString() ?? "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <DotsThreeVertical className="size-4" weight="light" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onSelect={() => detailMut.mutate(row.id)}
                            className="gap-2"
                          >
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {row.status === "draft" ||
                          row.status === "packed" ? (
                            <>
                              <DropdownMenuSeparator />
                              {row.status === "draft" ? (
                                <DropdownMenuItem
                                  onSelect={() => setTransition({ type: "pack", target: row })}
                                  className="gap-2"
                                >
                                  <Check className="size-3.5" weight="light" />
                                  Kemas
                                </DropdownMenuItem>
                              ) : null}
                              {row.status === "packed" ? (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setTransition({
                                      type: "ship",
                                      target: row,
                                    })
                                  }
                                  disabled={!canShip}
                                  className="gap-2"
                                >
                                  <PaperPlaneTilt className="size-3.5" weight="light" />
                                  Kirim
                                </DropdownMenuItem>
                              ) : null}
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "cancel", target: row })}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <X className="size-3.5" weight="light" />
                                Batalkan
                              </DropdownMenuItem>
                            </>
                          ) : null}
                          {row.status === "shipped" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "complete", target: row })}
                                className="gap-2"
                              >
                                <CheckCircle className="size-3.5" weight="light" />
                                Selesaikan
                              </DropdownMenuItem>
                            </>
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

      <DeliveryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={onSaved}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {detail?.deliveryNumber ?? "Pengiriman"}
            </DialogTitle>
            {detail ? (
              <DialogDescription className="flex items-center gap-2">
                {detail.salesOrder?.orderNumber ?? "—"}
                <StatusBadge status={detail.status} />
              </DialogDescription>
            ) : null}
          </DialogHeader>
          {detail ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <DetailField label="Gudang" value={detail.warehouse?.name ?? "—"} />
                <DetailField label="Tanggal" value={formatDate(detail.deliveryDate)} />
                <DetailField label="Status" value={detail.status} />
              </div>
              <div className="overflow-hidden rounded-lg border border-black/5 dark:border-white/[0.08]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[11px] uppercase tracking-wide">Produk</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                      <TableHead className="text-[11px] uppercase tracking-wide">Batch</TableHead>
                      <TableHead className="text-[11px] uppercase tracking-wide">Serial</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <span className="text-xs font-medium">
                            {item.variant?.variantName ?? "—"}
                          </span>
                          <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                            {item.variant?.sku ?? ""}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatQuantity(item.quantity)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {item.batch?.batchNumber ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {item.serial?.serialNumber ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {detail.notes ? (
                <p className="text-xs text-muted-foreground">{detail.notes}</p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={transition !== null}
        onOpenChange={(o) => {
          if (!o) setTransition(null);
        }}
        title={transition ? transitionConfig[transition.type].title : ""}
        description={transition ? transitionConfig[transition.type].desc : ""}
        confirmLabel={transition ? transitionConfig[transition.type].label : ""}
        variant={transition?.type === "cancel" ? "destructive" : "default"}
        onConfirm={() => {
          if (transition)
            transitionMut.mutate({ type: transition.type, id: transition.target.id });
        }}
        loading={transitionMut.isPending}
      />
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm capitalize">{value}</span>
    </div>
  );
}