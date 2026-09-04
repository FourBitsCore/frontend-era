"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Check, X } from "@phosphor-icons/react";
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ApprovalRow = {
  id: string;
  documentType: string;
  documentId: string;
  documentNumber: string;
  status: string;
  currentStep: number;
  totalSteps: number;
  createdAt: string;
};

export default function ApprovalsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canApprove = hasPermission("approval_requests:approve");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [confirm, setConfirm] = useState<{ id: string; action: "approve" | "reject"; label: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<ApprovalRow>({
    path: "/approval-requests",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/approval-requests"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/approval-requests/${id}/${action}`),
    onSuccess: () => {
      toast.success("Persetujuan diperbarui");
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
        title="Persetujuan"
        description="Antrian dokumen yang menunggu persetujuan Anda."
      />

      <div className="flex flex-col gap-4">
        <div className="w-full sm:w-48">
          <Select value={status || "__all"} onValueChange={(v) => { setStatus(v === "__all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Semua status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">Semua status</SelectItem>
              {["pending","approved","rejected","cancelled"].map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Tipe</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor Dokumen</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Step</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Dibuat</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={6}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={6}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={6}><EmptyState title="Tidak ada antrian persetujuan" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="text-xs uppercase">{row.documentType.replace('_',' ')}</TableCell>
                    <TableCell className="font-mono text-xs font-medium">{row.documentNumber}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-xs">{row.currentStep} / {row.totalSteps}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      {row.status === "pending" && canApprove && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "approve", label: "Setujui" })} className="gap-2"><Check className="size-3.5" weight="light" /> Setujui</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "reject", label: "Tolak" })} className="gap-2 text-destructive focus:text-destructive"><X className="size-3.5" weight="light" /> Tolak</DropdownMenuItem>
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
        description={confirm?.action === "approve" ? "Dokumen akan disetujui dan lanjut ke step berikutnya." : "Dokumen akan ditolak."}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant={confirm?.action === "reject" ? "destructive" : "default"}
      />
    </div>
  );
}