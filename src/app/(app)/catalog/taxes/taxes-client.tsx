"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, TrashSimple } from "@phosphor-icons/react";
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
import { Badge } from "@/components/ui/badge";
import TaxFormDialog from "./tax-form";

type TaxRow = {
  id: string;
  code: string;
  name: string;
  rate: string;
  isInclusive: boolean;
  status: string;
};

export default function TaxesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("taxes:create");
  const canUpdate = hasPermission("taxes:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TaxRow | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<TaxRow | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<TaxRow>({
    path: "/taxes",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/taxes"]) });
  }

  const deactivateMut = useMutation({
    mutationFn: (tax: TaxRow) =>
      api.patch(`/taxes/${tax.id}`, { status: "inactive" }),
    onSuccess: () => {
      toast.success("Pajak dinonaktifkan");
      invalidate();
      setDeactivateTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menonaktifkan pajak");
    },
  });

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: TaxRow) {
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
        title="Pajak"
        description="Tarif pajak untuk dokumen penjualan dan pembelian."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah pajak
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
                <TableHead>Tarif</TableHead>
                <TableHead>Inklusif</TableHead>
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
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data pajak.</span>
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
                      title="Belum ada pajak"
                      description="Tambah tarif pajak pertama untuk dokumen pajak."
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
                    <TableCell className="text-xs tabular-nums">{row.rate}%</TableCell>
                    <TableCell>
                      <Badge variant={row.isInclusive ? "default" : "secondary"}>
                        {row.isInclusive ? "Inklusif" : "Eksklusif"}
                      </Badge>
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
                              onSelect={() => setDeactivateTarget(row)}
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

      <TaxFormDialog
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
        title="Non-aktifkan Pajak"
        description={`Yakin ingin menonaktifkan pajak "${deactivateTarget?.name ?? ""}"? Pajak tidak dapat digunakan di dokumen transaksi baru.`}
        confirmLabel="Non-aktifkan"
        onConfirm={() => {
          if (deactivateTarget) deactivateMut.mutate(deactivateTarget);
        }}
        loading={deactivateMut.isPending}
      />
    </div>
  );
}
