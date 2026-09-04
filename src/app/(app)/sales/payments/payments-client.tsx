"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Eye, X } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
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
import PaymentFormDialog from "./payment-form";

type PaymentRow = {
  id: string;
  paymentNumber: string;
  customer: { id: string; code: string; name: string } | null;
  invoice: { id: string; invoiceNumber: string } | null;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string | null;
  status: string;
};

type PaymentDetail = {
  id: string;
  paymentNumber: string;
  customer: { code: string; name: string } | null;
  invoice: { invoiceNumber: string } | null;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string | null;
  notes: string | null;
  status: string;
};

export default function PaymentsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("customer_payments:create");
  const canVoid = hasPermission("customer_payments:void");

  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);

  const [detail, setDetail] = useState<PaymentDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [voidTarget, setVoidTarget] = useState<PaymentRow | null>(null);
  const [voidOpen, setVoidOpen] = useState(false);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<PaymentRow>({
    path: "/customer-payments",
    params: {
      page,
      limit: 20,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/customer-payments"]) });
  }

  const detailMut = useMutation({
    mutationFn: (id: string) => api.get<PaymentDetail>(`/customer-payments/${id}`),
    onSuccess: (data) => {
      setDetail(data);
      setDetailOpen(true);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memuat detail");
    },
  });

  const voidMut = useMutation({
    mutationFn: (id: string) =>
      api.post(`/customer-payments/${id}/void`, undefined, {
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: () => {
      toast.success("Pembayaran divoid");
      invalidate();
      setVoidOpen(false);
      setVoidTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal mem-void pembayaran");
    },
  });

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
        title="Pembayaran"
        description="Pembayaran yang diterima dari pelanggan atas invoice."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Catat pembayaran
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Pelanggan</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Invoice</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Metode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Jumlah</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data pembayaran.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyState
                      title="Belum ada pembayaran"
                      description="Catat pembayaran pertama dari pelanggan."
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
                      {row.paymentNumber}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-sm">
                      {row.customer?.name ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {row.invoice?.invoiceNumber ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.paymentDate)}
                    </TableCell>
                    <TableCell className="text-xs capitalize">{row.paymentMethod}</TableCell>
                    <TableCell className="text-xs tabular-nums">{formatMoney(row.amount)}</TableCell>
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
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem
                            onSelect={() => detailMut.mutate(row.id)}
                            className="gap-2"
                          >
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {canVoid && row.status === "posted" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => {
                                  setVoidTarget(row);
                                  setVoidOpen(true);
                                }}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <X className="size-3.5" weight="light" />
                                Void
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

      <PaymentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={onSaved} />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {detail?.paymentNumber ?? "Pembayaran"}
            </DialogTitle>
            {detail ? (
              <DialogDescription className="flex items-center gap-2">
                {detail.customer?.name ?? "—"}
                <StatusBadge status={detail.status} />
              </DialogDescription>
            ) : null}
          </DialogHeader>
          {detail ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <DetailField label="Tanggal" value={formatDate(detail.paymentDate)} />
                <DetailField label="Invoice" value={detail.invoice?.invoiceNumber ?? "—"} />
                <DetailField label="Metode" value={detail.paymentMethod} />
                <DetailField label="Status" value={detail.status} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-black/5 px-4 py-3 dark:border-white/[0.08]">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Jumlah
                </span>
                <span className="font-mono text-sm font-medium tabular-nums">
                  {formatMoney(detail.amount)}
                </span>
              </div>
              {detail.referenceNumber ? (
                <div className="flex items-center justify-between rounded-lg border border-black/5 px-4 py-3 dark:border-white/[0.08]">
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Referensi
                  </span>
                  <span className="font-mono text-xs">{detail.referenceNumber}</span>
                </div>
              ) : null}
              {detail.notes ? (
                <p className="text-xs text-muted-foreground">{detail.notes}</p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void pembayaran"
        description={`Void pembayaran "${voidTarget?.paymentNumber ?? ""}"? Akan membuat reversal jurnal. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Void"
        onConfirm={() => {
          if (voidTarget) voidMut.mutate(voidTarget.id);
        }}
        loading={voidMut.isPending}
        variant="destructive"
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