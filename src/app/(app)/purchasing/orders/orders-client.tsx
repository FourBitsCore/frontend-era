"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type OrderRow = {
  id: string;
  orderNumber: string;
  supplier: { id: string; code: string; name: string } | null;
  branch: { id: string; code: string; name: string } | null;
  orderDate: string;
  totalAmount: string;
  status: string;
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
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("purchase_orders:create");
  const canUpdate = hasPermission("purchase_orders:update");
  const canApprove = hasPermission("purchase_orders:approve");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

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
    router.push("/purchasing/orders/new");
  }

  function openEdit(row: OrderRow) {
    router.push(`/purchasing/orders/${row.id}/edit`);
  }

  function openDetail(row: OrderRow) {
    router.push(`/purchasing/orders/${row.id}`);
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

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor</TableHead>
                <TableHead>Supplier</TableHead>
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
                    <LoadError onRetry={() => refetch()} description="Gagal memuat data purchase order." />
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
