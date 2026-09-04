"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle,
  DotsThreeVertical,
  Eye,
  PencilSimple,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney, formatDate, formatQuantity } from "@/lib/format";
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
import OrderFormDialog from "./order-form";

type OrderRow = {
  id: string;
  orderNumber: string;
  supplier: { id: string; code: string; name: string } | null;
  branch: { id: string; code: string; name: string } | null;
  orderDate: string;
  totalAmount: string;
  status: string;
};

type OrderItem = {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  tax: { id: string; name: string; rate: string } | null;
};

type OrderDetail = {
  id: string;
  orderNumber: string;
  supplier: { code: string; name: string } | null;
  branch: { code: string; name: string } | null;
  purchaseRequest: { requestNumber: string } | null;
  orderDate: string;
  notes: string | null;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  totalAmount: string;
  status: string;
  items: OrderItem[];
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Disubmit" },
  { value: "approved", label: "Disetujui" },
  { value: "partially_received", label: "Diterima Sebagian" },
  { value: "received", label: "Diterima" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function OrdersClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("purchase_orders:create");
  const canUpdate = hasPermission("purchase_orders:update");
  const canApprove = hasPermission("purchase_orders:approve");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<OrderRow | null>(null);

  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [transition, setTransition] = useState<{
    type: "submit" | "approve" | "cancel";
    target: OrderRow;
  } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<OrderRow>({
    path: "/purchase-orders",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-orders"]) });
  }

  const detailMut = useMutation({
    mutationFn: (id: string) => api.get<OrderDetail>(`/purchase-orders/${id}`),
    onSuccess: (data) => {
      setDetail(data);
      setDetailOpen(true);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memuat detail");
    },
  });

  const transitionMut = useMutation({
    mutationFn: ({
      type,
      id,
    }: {
      type: "submit" | "approve" | "cancel";
      id: string;
    }) => api.post(`/purchase-orders/${id}/${type}`),
    onSuccess: () => {
      toast.success("Status purchase order diperbarui");
      invalidate();
      setTransition(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  const transitionLabels: Record<string, { title: string; desc: string; label: string }> = {
    submit: {
      title: "Submit purchase order",
      desc: "Submit purchase order ini untuk disetujui?",
      label: "Submit",
    },
    approve: {
      title: "Approve purchase order",
      desc: "Setujui purchase order ini?",
      label: "Approve",
    },
    cancel: {
      title: "Batalkan purchase order",
      desc: "Batalkan purchase order ini? Tindakan ini tidak dapat dibatalkan.",
      label: "Batalkan",
    },
  };

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: OrderRow) {
    setEditTarget(row);
    setDialogOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Pembelian"
        title="Purchase Order"
        description="Pesanan pembelian ke supplier. Submit untuk approval sebelum penerimaan barang."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Buat PO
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
              placeholder="Cari nomor PO atau supplier…"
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
                <TableHead className="text-[11px] uppercase tracking-wide">Supplier</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Total</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data purchase order.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState
                      title="Belum ada purchase order"
                      description="Buat PO pertama atau konversi dari purchase request yang telah disetujui."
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
                      {row.orderNumber}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-sm">
                      {row.supplier?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.orderDate)}
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">{formatMoney(row.totalAmount)}</TableCell>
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
                          {canUpdate && row.status === "draft" ? (
                            <DropdownMenuItem
                              onSelect={() => openEdit(row)}
                              className="gap-2"
                            >
                              <PencilSimple className="size-3.5" weight="light" />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                          {row.status === "draft" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "submit", target: row })}
                                className="gap-2"
                              >
                                <ArrowRight className="size-3.5" weight="light" />
                                Submit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "cancel", target: row })}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <X className="size-3.5" weight="light" />
                                Batalkan
                              </DropdownMenuItem>
                            </>
                          ) : null}
                          {row.status === "submitted" ? (
                            <>
                              <DropdownMenuSeparator />
                              {canApprove ? (
                                <DropdownMenuItem
                                  onSelect={() => setTransition({ type: "approve", target: row })}
                                  className="gap-2"
                                >
                                  <CheckCircle className="size-3.5" weight="light" />
                                  Approve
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
                          {row.status === "approved" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "cancel", target: row })}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <X className="size-3.5" weight="light" />
                                Batalkan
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

      <OrderFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        onSaved={onSaved}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {detail?.orderNumber ?? "Purchase Order"}
            </DialogTitle>
            {detail ? (
              <DialogDescription className="flex items-center gap-2">
                {detail.supplier?.name ?? "—"}
                <StatusBadge status={detail.status} />
              </DialogDescription>
            ) : null}
          </DialogHeader>
          {detail ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <DetailField label="Tanggal" value={formatDate(detail.orderDate)} />
                <DetailField label="Cabang" value={detail.branch?.name ?? "—"} />
                <DetailField label="Request" value={detail.purchaseRequest?.requestNumber ?? "—"} />
                <DetailField label="Status" value={detail.status} />
              </div>
              <div className="overflow-hidden rounded-lg border border-black/5 dark:border-white/[0.08]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[11px] uppercase tracking-wide">Produk</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Harga</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Diskon</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => {
                      const price = Number(item.unitPrice);
                      const qty = Number(item.quantity);
                      const disc = Number(item.discountAmount);
                      const subtotal = String(price * qty - disc);
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="text-xs">
                            <span className="font-medium">{item.variant?.variantName ?? "—"}</span>
                            {item.tax ? (
                              <span className="ml-2 text-[10px] text-muted-foreground">
                                +{item.tax.name} ({item.tax.rate}%)
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatQuantity(item.quantity)}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatMoney(item.unitPrice)}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatMoney(item.discountAmount)}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatMoney(subtotal)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col items-end gap-1 text-sm">
                <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatMoney(detail.subtotal)}</span>
                </div>
                <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatMoney(detail.discountTotal)}</span>
                </div>
                <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
                  <span>Pajak</span>
                  <span className="tabular-nums">{formatMoney(detail.taxTotal)}</span>
                </div>
                <div className="mt-1 flex w-full max-w-56 justify-between border-t border-black/5 pt-2 font-medium dark:border-white/[0.08]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(detail.totalAmount)}</span>
                </div>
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
        title={transition ? transitionLabels[transition.type].title : ""}
        description={transition ? transitionLabels[transition.type].desc : ""}
        confirmLabel={transition ? transitionLabels[transition.type].label : ""}
        variant={transition?.type === "cancel" ? "destructive" : "default"}
        onConfirm={() => {
          if (transition) transitionMut.mutate({ type: transition.type, id: transition.target.id });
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
