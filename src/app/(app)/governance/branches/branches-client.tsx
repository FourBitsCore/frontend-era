"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type BranchRow = {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
};

export default function BranchesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("branches:create");
  const canUpdate = hasPermission("branches:update");

  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ id: string; action: "deactivate"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<BranchRow>({
    path: "/branches",
    params: { page, limit: 20, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/branches"]) });
  }

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/branches", data),
    onSuccess: () => {
      toast.success("Cabang ditambahkan");
      invalidate();
      setDialogOpen(false);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan");
    },
  });

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/branches/${id}/${action}`),
    onSuccess: () => {
      toast.success("Cabang diperbarui");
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
        eyebrow="Tata Kelola"
        title="Cabang"
        description="Lokasi operasional dalam perusahaan."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Tambah Cabang
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={4}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={4}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={4}><EmptyState title="Belum ada cabang" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.code}</TableCell>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {row.status === "active" && canUpdate && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "deactivate", label: "Non-aktifkan", desc: "Cabang akan dinonaktifkan." })} className="gap-2 text-destructive focus:text-destructive">Non-aktifkan</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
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
        variant="destructive"
      />
    </div>
  );
}