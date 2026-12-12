"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, TrashSimple, Eye, Cube } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError } from "@/components/loading-state";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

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
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("products:create");
  const canUpdate = hasPermission("products:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [productType, setProductType] = useState<string>("");
  const [status, setStatus] = useState<string>("");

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
    router.push("/catalog/products/new");
  }

  function openEdit(row: ProductRow) {
    router.push(`/catalog/products/${row.id}/edit`);
  }

  function openDetail(row: ProductRow) {
    router.push(`/catalog/products/${row.id}`);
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

        {isPending ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted/50" />
            ))}
          </div>
        ) : error ? (
          <LoadError onRetry={() => refetch()} description="Gagal memuat data produk." />
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card dark:border-border">
            <EmptyState
              title="Belum ada produk"
              description="Tambah produk pertama untuk mulai mengelola inventori dan penjualan."
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((row) => (
                <ProductCard
                  key={row.id}
                  row={row}
                  canUpdate={canUpdate}
                  onDetail={() => openDetail(row)}
                  onEdit={() => openEdit(row)}
                  onDeactivate={() => {
                    setDeactivateTarget(row);
                    setDeactivateOpen(true);
                  }}
                />
              ))}
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card dark:border-border">
              <PaginationControls meta={meta} page={page} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>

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


function trackingLabel(row: ProductRow): string {
  return row.trackBatch && row.trackSerial
    ? "Batch + Serial"
    : row.trackBatch
      ? "Batch"
      : row.trackSerial
        ? "Serial"
        : "Tanpa pelacakan";
}

function ProductCard({
  row,
  canUpdate,
  onDetail,
  onEdit,
  onDeactivate,
}: {
  row: ProductRow;
  canUpdate: boolean;
  onDetail: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  return (
    <div className="group flex flex-col gap-3 rounded-2xl bg-foreground/[0.05] p-px transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.995] dark:bg-white/[0.08]">
      <div className="flex flex-1 flex-col gap-3 rounded-[calc(1rem-1px)] bg-card p-4 ring-1 ring-foreground/[0.04] dark:ring-white/[0.06]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-muted-foreground dark:bg-white/10">
              <Cube className="size-4" weight="light" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">{row.name}</p>
              <p className="truncate font-mono text-[11px] tabular-nums text-muted-foreground">{row.code}</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7 shrink-0 opacity-60 transition-opacity group-hover:opacity-100">
                <DotsThreeVertical className="size-4" weight="light" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onSelect={onDetail} className="gap-2">
                <Eye className="size-3.5" weight="light" />
                Detail
              </DropdownMenuItem>
              {canUpdate ? (
                <DropdownMenuItem onSelect={onEdit} className="gap-2">
                  <PencilSimple className="size-3.5" weight="light" />
                  Edit
                </DropdownMenuItem>
              ) : null}
              {canUpdate && row.status === "active" ? (
                <DropdownMenuItem onSelect={onDeactivate} className="gap-2 text-destructive focus:text-destructive">
                  <TrashSimple className="size-3.5" weight="light" />
                  Non-aktifkan
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p className="line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
          {row.description || "Tanpa deskripsi."}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{productTypeLabel(row.productType)}</Badge>
          {row.trackBatch || row.trackSerial ? (
            <Badge variant="outline" className="text-[10px] text-muted-foreground">{trackingLabel(row)}</Badge>
          ) : null}
          <span className="ml-auto">
            <StatusBadge status={row.status} />
          </span>
        </div>
      </div>
    </div>
  );
}
