"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Eye } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatQuantity } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
type BomRow = {
  id: string;
  finishedVariant: { sku: string; variantName: string };
  version: string;
  outputQuantity: string;
  isActive: boolean;
};

export default function BomsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("bill_of_materials:create");
  const canUpdate = hasPermission("bill_of_materials:update");

  const [page, setPage] = useState(1);
  const [activeOnly, setActiveOnly] = useState(true);
  const [confirm, setConfirm] = useState<{ id: string; action: "deactivate" | "reactivate"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<BomRow>({
    path: "/bill-of-materials",
    params: { page, limit: 20, activeOnly: activeOnly ? "true" : "false", sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/bill-of-materials"]) });
  }

  function openCreate() {
    router.push("/production/boms/new");
  }

  function openDetail(row: BomRow) {
    router.push(`/production/boms/${row.id}`);
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/bill-of-materials/${id}/${action}`),
    onSuccess: () => {
      toast.success("BOM diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Produksi"
        title="Bill of Materials"
        description="Resep produksi — material dan output untuk produk jadi."
        actions={
          canCreate ? (
            <Button size="sm" onClick={openCreate} className="rounded-full active:scale-[0.98]">
              Tambah BOM
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-48">
            <Select value={activeOnly ? "active" : "all"} onValueChange={(v) => { setActiveOnly(v === "active"); setPage(1); }}>
              <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Filter" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="all">Semua</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk Jadi</TableHead>
                <TableHead>Versi</TableHead>
                <TableHead className="text-right">Output Qty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={5}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={5}><LoadError onRetry={() => refetch()} description="Gagal memuat daftar BOM." /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5}><EmptyState title="Belum ada BOM" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="max-w-48 truncate text-sm"><span className="font-mono font-medium">{row.finishedVariant.sku}</span><br /><span className="text-muted-foreground">{row.finishedVariant.variantName}</span></TableCell>
                    <TableCell className="text-sm">{row.version}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatQuantity(row.outputQuantity)}</TableCell>
                    <TableCell><StatusBadge status={row.isActive ? "active" : "inactive"} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onSelect={() => openDetail(row)} className="gap-2">
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {row.isActive && canUpdate && (<DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "deactivate", label: "Non-aktifkan", desc: "BOM tidak bisa dipakai untuk produksi baru." })} className="gap-2">Non-aktifkan</DropdownMenuItem>)}
                          {!row.isActive && canUpdate && (<DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "reactivate", label: "Aktifkan", desc: "BOM bisa dipakai kembali." })} className="gap-2">Aktifkan</DropdownMenuItem>)}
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
        open={Boolean(confirm)}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.label ?? ""}
        description={confirm?.desc ?? ""}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant={confirm?.action === "deactivate" ? "destructive" : "default"}
      />
    </div>
  );
}