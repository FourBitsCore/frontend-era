"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, LockOpen, Lock } from "@phosphor-icons/react";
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
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type FpRow = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
};

export default function FiscalPeriodsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("fiscal_periods:create");
  const canUpdate = hasPermission("fiscal_periods:update");

  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ id: string; action: "close" | "open"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<FpRow>({
    path: "/fiscal-periods",
    params: { page, limit: 20, sort: "startDate:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/fiscal-periods"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/fiscal-periods/${id}/${action}`),
    onSuccess: () => {
      toast.success("Periode diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui periode");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Periode Fiskal"
        description="Kelola periode akuntansi. Periode tertutup tidak bisa menerima jurnal baru."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Tambah Periode
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Mulai</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Berakhir</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow><TableCell colSpan={5}><SkeletonRows count={4} /></TableCell></TableRow>
              ) : error ? (
                <TableRow><TableCell colSpan={5}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5}><EmptyState title="Belum ada periode" description="Tambah periode fiskal untuk mulai mencatat jurnal." /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.startDate)}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.endDate)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {["open","closed"].includes(row.status) && canUpdate && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {row.status === "open" && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "close", label: "Tutup Periode", desc: "Periode tertutup tidak bisa menerima jurnal baru." })} className="gap-2">
                                <Lock className="size-3.5" weight="light" /> Tutup
                              </DropdownMenuItem>
                            )}
                            {row.status === "closed" && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "open", label: "Buka Periode", desc: "Periode dibuka kembali untuk jurnal." })} className="gap-2">
                                <LockOpen className="size-3.5" weight="light" /> Buka
                              </DropdownMenuItem>
                            )}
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

      <FiscalPeriodFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={invalidate} />

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.label ?? ""}
        description={confirm?.desc ?? ""}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant="default"
      />
    </div>
  );
}

function FiscalPeriodFormDialog({
  open,
  onOpenChange,
  onSaved,
}: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  return (
    <div>
      {open && (
        <form className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-card rounded-2xl p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-4">Tambah Periode Fiskal</h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-[11px] uppercase tracking-wide text-muted-foreground">Nama *</label>
                <input className="h-9 text-sm border border-black/5 rounded-lg px-3" placeholder="2025" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] uppercase tracking-wide text-muted-foreground">Mulai *</label>
                  <input type="date" className="h-9 text-sm border border-black/5 rounded-lg px-3" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] uppercase tracking-wide text-muted-foreground">Berakhir *</label>
                  <input type="date" className="h-9 text-sm border border-black/5 rounded-lg px-3" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="px-4 py-2 text-sm rounded-full border border-black/5" onClick={() => onOpenChange(false)}>Batal</button>
                <button type="button" className="px-4 py-2 text-sm rounded-full bg-black text-white active:scale-[0.98]">Tambah</button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}