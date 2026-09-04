"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, Power, Tag } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import ProductTypeFormDialog from "./product-type-form";

type ProductTypeRow = {
  id: string;
  companyId: string | null;
  code: string;
  name: string;
  description: string | null;
  isStockable: boolean;
  isService: boolean;
  hasVariants: boolean;
  hasBom: boolean;
  status: string;
};

export default function ProductTypesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const roles = useAuthStore((s) => s.roles);
  const isAdmin = roles.includes("ADMIN");
  const canCreate = hasPermission("products:create");
  const canUpdate = hasPermission("products:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProductTypeRow | null>(null);

  const [deactivateTarget, setDeactivateTarget] = useState<ProductTypeRow | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<ProductTypeRow>({
    path: "/product-types",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      sort: "code:asc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/product-types"]) });
  }

  const deactivateMut = useMutation({
    mutationFn: (id: string) => api.post(`/product-types/${id}/deactivate`),
    onSuccess: () => {
      toast.success("Tipe produk dinonaktifkan");
      invalidate();
      setDeactivateTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menonaktifkan tipe produk");
    },
  });

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: ProductTypeRow) {
    setEditTarget(row);
    setDialogOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Tipe Produk"
        description="Klasifikasi produk. Tipe sistem (Simple, Variable, dll.) hanya bisa diubah oleh Admin."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah tipe
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="sm:w-72">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode atau nama…"
            className="h-9 text-sm"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Stok</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">BOM</TableHead>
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
                      <span>Gagal memuat data tipe produk.</span>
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
                      icon={<Tag className="size-5" weight="light" />}
                      title="Belum ada tipe produk"
                      description="Tambah tipe produk pertama untuk klasifikasi."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const isSystem = row.companyId === null;
                  return (
                    <TableRow
                      key={row.id}
                      className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                    >
                      <TableCell className="font-mono text-xs font-medium tabular-nums">
                        {row.code}
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        <div className="flex items-center gap-2">
                          {row.name}
                          {isSystem ? (
                            <Badge variant="secondary">Sistem</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{row.isStockable ? "Ada" : "—"}</TableCell>
                      <TableCell className="text-xs">{row.isStockable && row.hasVariants ? "Ya" : "—"}</TableCell>
                      <TableCell className="text-xs">{row.isStockable && row.hasBom ? "Ya" : "—"}</TableCell>
                      <TableCell>
                        <StatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {canUpdate && (isAdmin || !isSystem) ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8">
                                <DotsThreeVertical className="size-4" weight="light" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                                <PencilSimple className="size-3.5" weight="light" />
                                Edit
                              </DropdownMenuItem>
                              {row.status === "active" ? (
                                <DropdownMenuItem
                                  onSelect={() => setDeactivateTarget(row)}
                                  className="gap-2 text-destructive focus:text-destructive"
                                >
                                  <Power className="size-3.5" weight="light" />
                                  Nonaktifkan
                                </DropdownMenuItem>
                              ) : null}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>

      <ProductTypeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        onSaved={onSaved}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(o) => {
          if (!o) setDeactivateTarget(null);
        }}
        title="Nonaktifkan tipe produk"
        description={`Yakin ingin menonaktifkan "${deactivateTarget?.name ?? ""}"? Produk dengan tipe ini tidak bisa dibuat baru, namun produk yang sudah ada tetap tersimpan.`}
        confirmLabel="Nonaktifkan"
        onConfirm={() => {
          if (deactivateTarget) deactivateMut.mutate(deactivateTarget.id);
        }}
        loading={deactivateMut.isPending}
      />
    </div>
  );
}