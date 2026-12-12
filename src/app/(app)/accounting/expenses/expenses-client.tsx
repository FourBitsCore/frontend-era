"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney, formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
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

type ExpenseRow = {
  id: string;
  expenseDate: string;
  description: string;
  amount: string;
  account: { accountCode: string; accountName: string };
  branch: { code: string; name: string };
  status: string;
};

export default function ExpensesClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("expenses:create");
  const canPost = hasPermission("expenses:post");
  const canVoid = hasPermission("expenses:void");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [confirm, setConfirm] = useState<{ id: string; action: "post" | "void"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<ExpenseRow>({
    path: "/expenses",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/expenses"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/expenses/${id}/${action}`, undefined, { idempotencyKey: crypto.randomUUID() }),
    onSuccess: () => {
      toast.success("Pengeluaran diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui pengeluaran");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Pengeluaran"
        description="Catat biaya operasional. Posting akan membuat jurnal otomatis."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => router.push("/accounting/expenses/new")} className="rounded-full active:scale-[0.98]">
              Tambah Pengeluaran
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
              {["draft","posted","void"].map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Keterangan</TableHead>
                <TableHead>Akun</TableHead>
                <TableHead>Cabang</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={7}><LoadError onRetry={() => refetch()} /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={7}><EmptyState title="Belum ada pengeluaran" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="text-xs">{formatDate(row.expenseDate)}</TableCell>
                    <TableCell className="text-sm">{row.description}</TableCell>
                    <TableCell className="text-xs">{row.account.accountCode} — {row.account.accountName}</TableCell>
                    <TableCell className="text-xs">{row.branch.name}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatMoney(row.amount)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {["draft","posted"].includes(row.status) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {row.status === "draft" && canPost && (<DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "post", label: "Post Pengeluaran", desc: "Pengeluaran akan diposting dan membuat jurnal otomatis." })} className="gap-2">Post</DropdownMenuItem>)}
                            {row.status === "posted" && canVoid && (<DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "void", label: "Void Pengeluaran", desc: "Pengeluaran akan dibatalkan dengan reversal." })} className="gap-2 text-destructive focus:text-destructive">Void</DropdownMenuItem>)}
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
        variant={confirm?.action === "void" ? "destructive" : "default"}
      />
    </div>
  );
}