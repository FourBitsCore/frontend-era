"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, ListMagnifyingGlass, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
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
import PriceListFormDialog from "./price-list-form";
import PriceListItemsDialog from "./price-list-items";

type PriceListRow = {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
  _count?: { items: number };
};

type PriceListItem = {
  variantId: string;
  variant: {
    sku: string;
    variantName: string | null;
    product?: { code: string; name: string };
  };
  price: string;
  minQuantity: string;
};

type PriceListDetail = PriceListRow & {
  items: PriceListItem[];
};

export default function PriceListsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("price_lists:create");
  const canUpdate = hasPermission("price_lists:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PriceListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PriceListRow | null>(null);

  const [itemsListId, setItemsListId] = useState<string | null>(null);
  const [itemsTarget, setItemsTarget] = useState<PriceListRow | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<PriceListRow>({
    path: "/price-lists",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      sort: "code:asc",
    },
  });

  const itemsQuery = useQuery<PriceListDetail>({
    queryKey: [...scopedKey(["/price-lists", String(itemsListId)])],
    queryFn: () => api.get(`/price-lists/${itemsListId}`),
    enabled: Boolean(itemsListId),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/price-lists"]) });
  }

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: PriceListRow) {
    setEditTarget(row);
    setDialogOpen(true);
  }

  function openItems(row: PriceListRow) {
    setItemsListId(row.id);
    setItemsTarget(row);
  }

  function closeItems() {
    setItemsListId(null);
    setItemsTarget(null);
  }

  function onSaved() {
    invalidate();
  }

  function onItemsSaved() {
    invalidate();
    queryClient.invalidateQueries({
      queryKey: scopedKey(["/price-lists", String(itemsListId)]),
    });
  }

  const deleteMut = useMutation({
    mutationFn: (row: PriceListRow) => api.delete(`/price-lists/${row.id}`),
    onSuccess: () => {
      toast.success("Daftar harga dihapus");
      invalidate();
      setDeleteTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menghapus daftar harga");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Daftar Harga"
        description="Daftar harga untuk varian produk. Semua harga default dalam IDR."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah daftar harga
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
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Mata Uang</TableHead>
                <TableHead>Jumlah Item</TableHead>
                <TableHead className="w-16 text-right">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data daftar harga.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <EmptyState
                      title="Belum ada daftar harga"
                      description="Tambah daftar harga pertama untuk menentukan harga varian."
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
                    <TableCell className="text-sm font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs tabular-nums">{row.currencyCode}</TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">
                      {row._count?.items ?? 0} item
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <DotsThreeVertical className="size-4" weight="light" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onSelect={() => openItems(row)} className="gap-2">
                            <ListMagnifyingGlass className="size-3.5" weight="light" />
                            Kelola item
                          </DropdownMenuItem>
                          {canUpdate ? (
                            <>
                              <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                                <PencilSimple className="size-3.5" weight="light" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setDeleteTarget(row)}
                                className="gap-2 text-destructive focus:text-destructive"
                              >
                                <TrashSimple className="size-3.5" weight="light" />
                                Hapus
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

      <PriceListFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        onSaved={onSaved}
      />

      <PriceListItemsDialog
        open={Boolean(itemsListId)}
        onOpenChange={(o) => {
          if (!o) closeItems();
        }}
        target={itemsTarget}
        detail={itemsQuery.data}
        isPending={itemsQuery.isPending}
        error={itemsQuery.error ? true : false}
        onSaved={onItemsSaved}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title="Hapus Daftar Harga"
        description={`Yakin ingin menghapus daftar harga "${deleteTarget?.name ?? ""} (${deleteTarget?.code ?? ""})"? Tindakan ini akan menghapus semua konfigurasi harga item di dalamnya.`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget);
        }}
        loading={deleteMut.isPending}
      />
    </div>
  );
}
