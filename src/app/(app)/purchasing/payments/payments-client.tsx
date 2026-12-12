"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type PaymentRow = {
  id: string;
  paymentNumber: string;
  supplier: { id: string; code: string; name: string } | null;
  invoice: { id: string; invoiceNumber: string } | null;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string | null;
  status: string;
};

export default function PaymentsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("supplier_payments:create");
  const canVoid = hasPermission("supplier_payments:void");

  const [page, setPage] = useState(1);

  const [voidTarget, setVoidTarget] = useState<PaymentRow | null>(null);
  const [voidOpen, setVoidOpen] = useState(false);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<PaymentRow>({
    path: "/supplier-payments",
    params: {
      page,
      limit: 20,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/supplier-payments"]) });
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-invoices"]) });
  }

  const voidMut = useMutation({
    mutationFn: (id: string) =>
      api.post(`/supplier-payments/${id}/void`, undefined, {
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Pembelian"
        title="Pembayaran ke Pemasok"
        description="Pembayaran atas invoice pemasok."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={() => router.push("/purchasing/payments/new")}
            >
              Catat pembayaran
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor</TableHead>
                <TableHead>Pemasok</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Metode</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead>Status</TableHead>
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
                    <LoadError onRetry={() => refetch()} description="Gagal memuat data pembayaran." />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyState
                      title="Belum ada pembayaran"
                      description="Catat pembayaran pertama ke pemasok."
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
                    <TableCell className="max-w-56 truncate text-sm">
                      {row.supplier?.name ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {row.invoice?.invoiceNumber ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.paymentDate)}
                    </TableCell>
                    <TableCell className="text-xs capitalize">{row.paymentMethod}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(row.amount)}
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
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem
                            onSelect={() => router.push(`/purchasing/payments/${row.id}`)}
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
