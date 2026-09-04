"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, FileText } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney, formatDate } from "@/lib/format";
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import JournalFormDialog from "./journal-form";

type JournalRow = {
  id: string;
  journalNumber: string;
  journalDate: string;
  description: string;
  status: string;
  referenceType: string | null;
  referenceId: string | null;
  totalDebit: string;
  totalCredit: string;
};

export default function JournalsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("journal_entries:create");
  const canPost = hasPermission("journal_entries:post");
  const canVoid = hasPermission("journal_entries:void");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ id: string; action: "post" | "void"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<JournalRow>({
    path: "/journal-entries",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/journal-entries"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/journal-entries/${id}/${action}`, undefined, { idempotencyKey: crypto.randomUUID() }),
    onSuccess: () => {
      toast.success("Jurnal diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui jurnal");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Jurnal Umum"
        description="Catat jurnal manual. Jurnal harus balance (total debit = total kredit)."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Buat Jurnal
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="w-full sm:w-48">
          <Select value={status || "__all"} onValueChange={(v) => { setStatus(v === "__all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Semua status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">Semua status</SelectItem>
              {["draft","posted","void"].map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Keterangan</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide text-right">Total Debit</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide text-right">Total Kredit</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>
              ) : error ? (
                <TableRow><TableCell colSpan={7}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={7}><EmptyState title="Belum ada jurnal" description="Buat jurnal untuk mencatat transaksi manual." /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.journalNumber}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.journalDate)}</TableCell>
                    <TableCell className="max-w-48 truncate text-sm">{row.description}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatMoney(row.totalDebit)}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatMoney(row.totalCredit)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {["draft","posted"].includes(row.status) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {row.status === "draft" && canPost && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "post", label: "Post Jurnal", desc: "Jurnal akan diposting dan tidak bisa diedit." })} className="gap-2">
                                <FileText className="size-3.5" weight="light" /> Post
                              </DropdownMenuItem>
                            )}
                            {row.status === "posted" && canVoid && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "void", label: "Void Jurnal", desc: "Jurnal akan dibatalkan dengan reversal." })} className="gap-2 text-destructive focus:text-destructive">
                                Void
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

      <JournalFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={invalidate} />

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.label ?? ""}
        description={confirm?.desc ?? ""}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant={confirm?.action === "void" ? "destructive" : "default"}
      />
    </div>
  );
}