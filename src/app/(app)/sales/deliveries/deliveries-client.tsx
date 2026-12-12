"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { formatDate } from "@/lib/format";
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

type DeliveryRow = {
  id: string;
  deliveryNumber: string;
  salesOrder: { id: string; orderNumber: string } | null;
  warehouse: { id: string; code: string; name: string } | null;
  deliveryDate: string;
  status: string;
  itemCount?: number;
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "packed", label: "Dikemas" },
  { value: "shipped", label: "Dikirim" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function DeliveriesClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("deliveries:create");
  const canShip = hasPermission("deliveries:ship");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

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
              onClick={() => router.push("/sales/deliveries/new")}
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

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor</TableHead>
                <TableHead>Sales Order</TableHead>
                <TableHead>Gudang</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Status</TableHead>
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
                    <LoadError onRetry={() => refetch()} description="Gagal memuat data pengiriman." />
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
                            onSelect={() => router.push(`/sales/deliveries/${row.id}`)}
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
