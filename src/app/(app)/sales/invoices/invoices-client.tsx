"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Eye, PaperPlaneTilt, X } from "@phosphor-icons/react";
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
import InvoiceFormDialog from "./invoice-form";

type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  customer: { id: string; code: string; name: string } | null;
  branch: { id: string; code: string; name: string } | null;
  invoiceDate: string;
  dueDate: string | null;
  totalAmount: string;
  status: string;
};

type InvoiceItem = {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  tax: { id: string; name: string; rate: string } | null;
};

type InvoicePayment = {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  status: string;
};

type InvoiceDetail = {
  id: string;
  invoiceNumber: string;
  customer: { code: string; name: string } | null;
  branch: { code: string; name: string } | null;
  salesOrder: { orderNumber: string } | null;
  invoiceDate: string;
  dueDate: string | null;
  notes: string | null;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  items: InvoiceItem[];
  customerPayments: InvoicePayment[];
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Posted" },
  { value: "partially_paid", label: "Bayar Sebagian" },
  { value: "paid", label: "Lunas" },
  { value: "void", label: "Void" },
];

export default function InvoicesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("sales_invoices:create");
  const canPost = hasPermission("sales_invoices:post");
  const canVoid = hasPermission("sales_invoices:void");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);

  const [detail, setDetail] = useState<InvoiceDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [transition, setTransition] = useState<{
    type: "post" | "void";
    target: InvoiceRow;
  } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<InvoiceRow>({
    path: "/sales-invoices",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/sales-invoices"]) });
  }

  const detailMut = useMutation({
    mutationFn: (id: string) => api.get<InvoiceDetail>(`/sales-invoices/${id}`),
    onSuccess: (data) => {
      setDetail(data);
      setDetailOpen(true);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memuat detail");
    },
  });

  const transitionMut = useMutation({
    mutationFn: ({ type, id }: { type: "post" | "void"; id: string }) =>
      api.post(`/sales-invoices/${id}/${type}`, undefined, {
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
    setDialogOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Penjualan"
        title="Invoice"
        description="Tagihan penjualan ke pelanggan. Hanya dibuat draft, posting oleh akuntansi."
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
              placeholder="Cari nomor invoice atau pelanggan…"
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
                <TableHead className="text-[11px] uppercase tracking-wide">Pelanggan</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Jatuh Tempo</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Total</TableHead>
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
                      <span>Gagal memuat data invoice.</span>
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
                      title="Belum ada invoice"
                      description="Buat invoice pertama untuk mulai menagih pelanggan."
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
                    <TableCell className="max-w-64 truncate text-sm">
                      {row.customer?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.invoiceDate)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {row.dueDate ? formatDate(row.dueDate) : "—"}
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

      <InvoiceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={onSaved}
      />

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {detail?.invoiceNumber ?? "Invoice"}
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
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <DetailField label="Tanggal" value={formatDate(detail.invoiceDate)} />
                <DetailField label="Jatuh Tempo" value={detail.dueDate ? formatDate(detail.dueDate) : "—"} />
                <DetailField label="Cabang" value={detail.branch?.name ?? "—"} />
                <DetailField label="Sales Order" value={detail.salesOrder?.orderNumber ?? "—"} />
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
                            <span className="font-medium">
                              {item.variant?.variantName ?? "—"}
                            </span>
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

              {detail.customerPayments && detail.customerPayments.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-black/5 dark:border-white/[0.08]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-[11px] uppercase tracking-wide">Pembayaran</TableHead>
                        <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                        <TableHead className="text-[11px] uppercase tracking-wide">Metode</TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-wide">Jumlah</TableHead>
                        <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.customerPayments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs">{p.paymentNumber}</TableCell>
                          <TableCell className="text-xs tabular-nums">{formatDate(p.paymentDate)}</TableCell>
                          <TableCell className="text-xs capitalize">{p.paymentMethod}</TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatMoney(p.amount)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={p.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
        open={transition !== null}
        onOpenChange={(o) => {
          if (!o) setTransition(null);
        }}
        title={transition?.type === "post" ? "Post invoice" : "Void invoice"}
        description={
          transition?.type === "post"
            ? "Post invoice ini? Akan membuat jurnal akuntansi (debit AR, kredit Revenue + Pajak)."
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

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm capitalize">{value}</span>
    </div>
  );
}