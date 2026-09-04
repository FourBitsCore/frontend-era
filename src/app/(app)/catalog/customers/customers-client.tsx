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
import { formatMoney } from "@/lib/format";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CustomerFormDialog from "./customer-form";

type CustomerRow = {
  id: string;
  companyId: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  creditLimit: string;
  status: string;
  createdAt: string;
};

export default function CustomersClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("customers:create");
  const canUpdate = hasPermission("customers:update");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = useState<string>("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CustomerRow | null>(null);

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<CustomerRow | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<CustomerRow>({
    path: "/customers",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: status || undefined,
      sort: "createdAt:desc",
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/customers"]) });
  }

  const deactivateMut = useMutation({
    mutationFn: (id: string) => api.post(`/customers/${id}/deactivate`),
    onSuccess: () => {
      toast.success("Pelanggan dinonaktifkan");
      invalidate();
      setDeactivateOpen(false);
      setDeactivateTarget(null);
    },
    onError: (e) => {
      const msg = e instanceof ApiError ? e.message : "Gagal menonaktifkan pelanggan";
      toast.error(msg);
    },
  });

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: CustomerRow) {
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
        title="Pelanggan"
        description="Master pelanggan perusahaan aktif. Data dinonaktifkan tanpa menghapus riwayat transaksi."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah pelanggan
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
              placeholder="Cari kode atau nama…"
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
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Non-aktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Kontak</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Limit Kredit</TableHead>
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
                      <span>Gagal memuat data pelanggan.</span>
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
                      title="Belum ada pelanggan"
                      description="Tambah pelanggan pertama untuk mulai mengelola penjualan."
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
                    <TableCell className="text-xs text-muted-foreground">
                      {row.email ?? row.phone ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {formatMoney(row.creditLimit)}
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

      <CustomerFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        onSaved={onSaved}
      />

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Non-aktifkan pelanggan"
        description={`Yakin ingin menonaktifkan "${deactivateTarget?.name ?? ""}"? Pelanggan tidak dapat dipakai di dokumen baru, namun riwayat transaksi tetap tersimpan.`}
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