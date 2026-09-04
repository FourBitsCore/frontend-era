"use client";

import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, TrashSimple, Eye } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormDialog } from "@/components/form-dialog";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import ProductFormDialog from "./product-form";

type ProductRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  productType: string;
  productTypeId: string | null;
  categoryId: string | null;
  brandId: string | null;
  baseUnitId: string | null;
  baseUnit?: { id: string; code: string; name: string } | null;
  trackBatch: boolean;
  trackSerial: boolean;
  status: string;
  createdAt: string;
};

type ProductVariant = {
  id: string;
  productId: string;
  sku: string;
  barcode: string | null;
  variantName: string | null;
  unitId: string | null;
  costPrice: string;
  sellingPrice: string;
  weightGram: string | null;
  status: string;
};

type ProductDetail = ProductRow & {
  variants: ProductVariant[];
};

const PRODUCT_TYPES = [
  { value: "simple", label: "Simple" },
  { value: "variable", label: "Variable" },
  { value: "service", label: "Service" },
  { value: "raw_material", label: "Bahan Baku" },
  { value: "finished_good", label: "Barang Jadi" },
];

function productTypeLabel(value: string): string {
  return PRODUCT_TYPES.find((t) => t.value === value)?.label ?? value;
}

export default function ProductsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("products:create");
  const canUpdate = hasPermission("products:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [productType, setProductType] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProductRow | null>(null);

  const [detailId, setDetailId] = useState<string | null>(null);

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<ProductRow | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<ProductRow>({
    path: "/products",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      productType: productType || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  const detailQuery = useQuery<ProductDetail>({
    queryKey: [...scopedKey(["/products", String(detailId)])],
    queryFn: () => api.get(`/products/${detailId}`),
    enabled: Boolean(detailId),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/products"]) });
  }

  const deactivateMut = useMutation({
    mutationFn: (id: string) => api.post(`/products/${id}/deactivate`),
    onSuccess: () => {
      toast.success("Produk dinonaktifkan");
      invalidate();
      setDeactivateOpen(false);
      setDeactivateTarget(null);
    },
    onError: (e) => {
      const msg = e instanceof ApiError ? e.message : "Gagal menonaktifkan produk";
      toast.error(msg);
    },
  });

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: ProductRow) {
    setEditTarget(row);
    setDialogOpen(true);
  }

  function openDetail(row: ProductRow) {
    setDetailId(row.id);
  }

  function closeDetail() {
    setDetailId(null);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Produk"
        description="Master produk dan varian. Produk dinonaktifkan tanpa menghapus riwayat transaksi."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah produk
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode, nama, atau SKU…"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <div className="sm:w-44">
              <Select
                value={productType || "__all"}
                onValueChange={(v) => {
                  setProductType(v === "__all" ? "" : v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="Tipe produk" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Semua tipe</SelectItem>
                  {PRODUCT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:w-40">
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
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="inactive">Non-aktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tipe</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Pelacakan</TableHead>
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
                      <span>Gagal memuat data produk.</span>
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
                      title="Belum ada produk"
                      description="Tambah produk pertama untuk mulai mengelola inventori dan penjualan."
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
                      {row.code}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-sm font-medium">
                      {row.name}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="secondary">{productTypeLabel(row.productType)}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.trackBatch && row.trackSerial
                        ? "Batch + Serial"
                        : row.trackBatch
                          ? "Batch"
                          : row.trackSerial
                            ? "Serial"
                            : "—"}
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
                          <DropdownMenuItem onSelect={() => openDetail(row)} className="gap-2">
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {canUpdate ? (
                            <DropdownMenuItem
                              onSelect={() => openEdit(row)}
                              className="gap-2"
                            >
                              <PencilSimple className="size-3.5" weight="light" />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                          {canUpdate && row.status === "active" ? (
                            <DropdownMenuItem
                              onSelect={() => {
                                setDeactivateTarget(row);
                                setDeactivateOpen(true);
                              }}
                              className="gap-2 text-destructive focus:text-destructive"
                            >
                              <TrashSimple className="size-3.5" weight="light" />
                              Non-aktifkan
                            </DropdownMenuItem>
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

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        onSaved={onSaved}
      />

      <FormDialog
        open={Boolean(detailId)}
        onOpenChange={(o) => {
          if (!o) closeDetail();
        }}
        title="Detail Produk"
        description={detailQuery.data ? `${detailQuery.data.code} · ${detailQuery.data.name}` : undefined}
        className="max-w-2xl"
      >
        {detailQuery.isPending ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
        ) : detailQuery.error || !detailQuery.data ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Gagal memuat detail.</div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <Row label="Tipe Produk" value={productTypeLabel(detailQuery.data!.productType)} />
              <Row label="Status" value={detailQuery.data!.status} />
              <Row label="Base Unit" value={detailQuery.data!.baseUnit ? `${detailQuery.data!.baseUnit.code} · ${detailQuery.data!.baseUnit.name}` : detailQuery.data!.baseUnitId ?? "—"} />
              <Row label="Pelacakan" value={detailQuery.data!.trackBatch && detailQuery.data!.trackSerial ? "Batch + Serial" : detailQuery.data!.trackBatch ? "Batch" : detailQuery.data!.trackSerial ? "Serial" : "—"} />
            </div>
            <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px] uppercase tracking-wide">SKU</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wide">Cost</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wide">Harga Jual</TableHead>
                    <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailQuery.data.variants.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                        Belum ada varian.
                      </TableCell>
                    </TableRow>
                  ) : (
                    detailQuery.data.variants.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-mono text-xs tabular-nums">{v.sku}</TableCell>
                        <TableCell className="text-xs">{v.variantName ?? "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{formatMoney(v.costPrice)}</TableCell>
                        <TableCell className="text-xs tabular-nums">{formatMoney(v.sellingPrice)}</TableCell>
                        <TableCell>
                          <StatusBadge status={v.status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </FormDialog>

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Non-aktifkan produk"
        description={`Yakin ingin menonaktifkan "${deactivateTarget?.name ?? ""}"? Produk tidak dapat dipakai di dokumen baru, namun riwayat transaksi tetap tersimpan.`}
        confirmLabel="Non-aktifkan"
        onConfirm={() => {
          if (deactivateTarget) deactivateMut.mutate(deactivateTarget.id);
        }}
        loading={deactivateMut.isPending}
        variant="destructive"
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}
