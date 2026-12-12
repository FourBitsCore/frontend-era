"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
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

type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  supplier: { id: string; name: string; code: string } | null;
  purchaseOrder: { id: string; orderNumber: string } | null;
  supplierInvoiceNumber: string | null;
  invoiceDate: string;
  dueDate: string | null;
  totalAmount: string;
  status: string;
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Posted" },
  { value: "partially_paid", label: "Bayar Sebagian" },
  { value: "paid", label: "Lunas" },
  { value: "void", label: "Void" },
];

export default function InvoicesClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("purchase_invoices:create");
  const canPost = hasPermission("purchase_invoices:post");
  const canVoid = hasPermission("purchase_invoices:void");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

  const [transition, setTransition] = useState<{
    type: "post" | "void";
    target: InvoiceRow;
  } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<InvoiceRow>({
    path: "/purchase-invoices",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-invoices"]) });
  }

  const transitionMut = useMutation({
    mutationFn: ({ type, id }: { type: "post" | "void"; id: string }) =>
      api.post(`/purchase-invoices/${id}/${type}`, undefined, {
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: () => {
      toast.success("Status invoice diperbarui");
      invalidate();
      setTransition(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  function openCreate() {
    router.push("/purchasing/invoices/new");
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Pembelian"
        title="Purchase Invoice"
        description="Tagihan dari pemasok. Hanya dibuat draft, posting oleh akuntansi."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Buat invoice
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
              placeholder="Cari nomor invoice atau pemasok…"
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
                <TableHead>Pemasok</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Jatuh Tempo</TableHead>
                <TableHead className="text-right">Total</TableHead>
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
                    <LoadError onRetry={() => refetch()} description="Gagal memuat data invoice." />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState
                      title="Belum ada invoice"
                      description="Buat purchase invoice pertama dari PO."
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
                      {row.invoiceNumber}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-sm">
                      {row.supplier?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.invoiceDate)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {row.dueDate ? formatDate(row.dueDate) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(row.totalAmount)}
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
                            onSelect={() => router.push(`/purchasing/invoices/${row.id}`)}
                            className="gap-2"
                          >
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {row.status === "draft" && canPost ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "post", target: row })}
                                className="gap-2"
                              >
                                <PaperPlaneTilt className="size-3.5" weight="light" />
                                Post
                              </DropdownMenuItem>
                            </>
                          ) : null}
                          {row.status === "posted" && canVoid ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setTransition({ type: "void", target: row })}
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
        open={transition !== null}
        onOpenChange={(o) => {
          if (!o) setTransition(null);
        }}
        title={transition?.type === "post" ? "Post invoice" : "Void invoice"}
        description={
          transition?.type === "post"
            ? "Post invoice ini? Akan membuat jurnal akuntansi (debit GR/IR, debit Pajak, kredit Hutang)."
            : "Void invoice ini? Akan membuat reversal jurnal. Tindakan ini tidak dapat dibatalkan."
        }
        confirmLabel={transition?.type === "post" ? "Post" : "Void"}
        variant={transition?.type === "void" ? "destructive" : "default"}
        onConfirm={() => {
          if (transition) transitionMut.mutate({ type: transition.type, id: transition.target.id });
        }}
        loading={transitionMut.isPending}
      />
    </div>
  );
}
