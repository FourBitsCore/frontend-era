"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle,
  DotsThreeVertical,
  Eye,
  PencilSimple,
  X,
  XCircle,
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
import RequestFormDialog from "./request-form";

type RequestRow = {
  id: string;
  requestNumber: string;
  branch: { id: string; code: string; name: string } | null;
  requestDate: string;
  totalAmount: string;
  status: string;
};

type RequestItem = {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  notes: string | null;
};

type RequestDetail = {
  id: string;
  requestNumber: string;
  branch: { code: string; name: string } | null;
  requestDate: string;
  notes: string | null;
  status: string;
  items: RequestItem[];
};

type SupplierOption = { id: string; code: string; name: string; status: string };
type PaginatedResponse<T> = { data: T[]; meta: unknown };

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Disubmit" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function RequestsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("purchase_requests:create");
  const canUpdate = hasPermission("purchase_requests:update");
  const canApprove = hasPermission("purchase_requests:approve");
  const canConvert = hasPermission("purchase_orders:create");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RequestRow | null>(null);

  const [detail, setDetail] = useState<RequestDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [transition, setTransition] = useState<{
    type: "submit" | "approve" | "reject" | "cancel";
    target: RequestRow;
  } | null>(null);

  const [convertTarget, setConvertTarget] = useState<RequestRow | null>(null);
  const [convertOpen, setConvertOpen] = useState(false);
  const [convertSupplierId, setConvertSupplierId] = useState("");

  const { rows, meta, isPending, error, refetch } = usePaginatedList<RequestRow>({
    path: "/purchase-requests",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-requests"]) });
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-orders"]) });
  }

  const detailMut = useMutation({
    mutationFn: (id: string) => api.get<RequestDetail>(`/purchase-requests/${id}`),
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
      type: "submit" | "approve" | "reject" | "cancel";
      id: string;
    }) => api.post(`/purchase-requests/${id}/${type}`),
    onSuccess: () => {
      toast.success("Status purchase request diperbarui");
      invalidate();
      setTransition(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  const convertMut = useMutation({
    mutationFn: ({ id, supplierId }: { id: string; supplierId: string }) =>
      api.post(`/purchase-requests/${id}/convert`, { supplierId }),
    onSuccess: () => {
      toast.success("Purchase request dikonversi ke Purchase Order");
      invalidate();
      setConvertOpen(false);
      setConvertTarget(null);
      setConvertSupplierId("");
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal mengkonversi");
    },
  });

  const transitionLabels: Record<string, { title: string; desc: string; label: string }> = {
    submit: {
      title: "Submit purchase request",
      desc: "Submit purchase request ini untuk disetujui?",
      label: "Submit",
    },
    approve: {
      title: "Approve purchase request",
      desc: "Setujui purchase request ini? Setelah disetujui, dapat dikonversi ke PO.",
      label: "Approve",
    },
    reject: {
      title: "Reject purchase request",
      desc: "Tolak purchase request ini?",
      label: "Tolak",
    },
    cancel: {
      title: "Batalkan purchase request",
      desc: "Batalkan purchase request ini? Tindakan ini tidak dapat dibatalkan.",
      label: "Batalkan",
    },
  };

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: RequestRow) {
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
        title="Purchase Request"
        description="Permintaan pembelian barang. Submit untuk approval, lalu konversi ke PO."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Buat request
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
              placeholder="Cari nomor request…"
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
                <TableHead className="text-[11px] uppercase tracking-wide">Cabang</TableHead>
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
                      <span>Gagal memuat data purchase request.</span>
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
                      title="Belum ada purchase request"
                      description="Buat purchase request pertama untuk mulai proses pembelian."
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
                      {row.requestNumber}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-sm">
                      {row.branch?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.requestDate)}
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
                                onSelect={() => setTransition({ type: "reject", target: row })}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <XCircle className="size-3.5" weight="light" />
                                Reject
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
                          {row.status === "approved" && canConvert ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => {
                                  setConvertTarget(row);
                                  setConvertSupplierId("");
                                  setConvertOpen(true);
                                }}
                                className="gap-2"
                              >
                                <ArrowRight className="size-3.5" weight="light" />
                                Konversi ke PO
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

      <RequestFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget ? { id: editTarget.id, branchId: editTarget.branch?.id ?? "", requestDate: editTarget.requestDate } : null}
        onSaved={onSaved}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {detail?.requestNumber ?? "Purchase Request"}
            </DialogTitle>
            {detail ? (
              <DialogDescription className="flex items-center gap-2">
                {detail.branch?.name ?? "—"}
                <StatusBadge status={detail.status} />
              </DialogDescription>
            ) : null}
          </DialogHeader>
          {detail ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <DetailField label="Tanggal" value={formatDate(detail.requestDate)} />
                <DetailField label="Cabang" value={detail.branch?.name ?? "—"} />
                <DetailField label="Status" value={detail.status} />
              </div>
              <div className="overflow-hidden rounded-lg border border-black/5 dark:border-white/[0.08]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[11px] uppercase tracking-wide">Produk</TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                      <TableHead className="text-[11px] uppercase tracking-wide">Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-xs">
                          <span className="font-medium">{item.variant?.variantName ?? "—"}</span>
                          <span className="ml-2 font-mono text-muted-foreground">{item.variant?.sku}</span>
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatQuantity(item.quantity)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.notes ?? "—"}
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
        title={transition ? transitionLabels[transition.type].title : ""}
        description={transition ? transitionLabels[transition.type].desc : ""}
        confirmLabel={transition ? transitionLabels[transition.type].label : ""}
        variant={transition?.type === "cancel" || transition?.type === "reject" ? "destructive" : "default"}
        onConfirm={() => {
          if (transition) transitionMut.mutate({ type: transition.type, id: transition.target.id });
        }}
        loading={transitionMut.isPending}
      />

      <ConvertDialog
        open={convertOpen}
        onOpenChange={setConvertOpen}
        target={convertTarget}
        supplierId={convertSupplierId}
        onSupplierChange={setConvertSupplierId}
        onConfirm={() => {
          if (convertTarget && convertSupplierId) {
            convertMut.mutate({ id: convertTarget.id, supplierId: convertSupplierId });
          }
        }}
        loading={convertMut.isPending}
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

function ConvertDialog({
  open,
  onOpenChange,
  target,
  supplierId,
  onSupplierChange,
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  target: RequestRow | null;
  supplierId: string;
  onSupplierChange: (v: string) => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  const suppliersQuery = useQuery({
    queryKey: scopedKey(["/suppliers-list"]),
    queryFn: () =>
      api.get<PaginatedResponse<SupplierOption>>("/suppliers?limit=100&sort=name:asc&status=active"),
    enabled: open,
  });

  const suppliers = suppliersQuery.data?.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Konversi ke Purchase Order</DialogTitle>
          <DialogDescription>
            Pilih supplier untuk Purchase Order yang dibuat dari &quot;{target?.requestNumber ?? ""}&quot;.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Supplier *
            </span>
            <Select value={supplierId} onValueChange={onSupplierChange}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Pilih supplier" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.length === 0 ? (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    {suppliersQuery.isPending ? "Memuat…" : "Tidak ada supplier"}
                  </div>
                ) : (
                  suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              disabled={!supplierId || loading}
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={onConfirm}
            >
              {loading ? "Memproses…" : "Konversi"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
