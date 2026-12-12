"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { formatMoney, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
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

type RequestRow = {
  id: string;
  requestNumber: string;
  branch: { id: string; code: string; name: string } | null;
  requestDate: string;
  totalAmount: string;
  status: string;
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
  const router = useRouter();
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
    router.push("/purchasing/requests/new");
  }

  function openEdit(row: RequestRow) {
    router.push(`/purchasing/requests/${row.id}/edit`);
  }

  function openDetail(row: RequestRow) {
    router.push(`/purchasing/requests/${row.id}`);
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

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor</TableHead>
                <TableHead>Cabang</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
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
                    <LoadError onRetry={() => refetch()} description="Gagal memuat data purchase request." />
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
                            onSelect={() => openDetail(row)}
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
