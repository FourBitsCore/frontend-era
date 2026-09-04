"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

type AuditRow = {
  id: string;
  action: string;
  tableName: string;
  recordId: string;
  actor: { username: string; fullName: string };
  ipAddress: string | null;
  createdAt: string;
};

export default function AuditLogsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canRead = hasPermission("audit_logs:read");

  const [page, setPage] = useState(1);
  const [action, setAction] = useState<string>("");

  const { rows, meta, isPending, error, refetch } = usePaginatedList<AuditRow>({
    path: "/audit-logs",
    params: { page, limit: 20, action: action || undefined, sort: "createdAt:desc" },
    enabled: canRead,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tata Kelola"
        title="Audit Log"
        description={canRead ? "Riwayat aktivitas sistem untuk keperluan audit dan keamanan." : "Anda tidak memiliki izin untuk melihat audit log."}
      />

      {!canRead ? (
        <div className="rounded-2xl border border-black/5 bg-card px-6 py-12 text-center dark:border-white/[0.08]">
          <p className="text-muted-foreground">Tidak memiliki akses untuk melihat audit log.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="w-full sm:w-48">
            <Select value={action || "__all"} onValueChange={(v) => { setAction(v === "__all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Filter aksi" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Semua aksi</SelectItem>
                {["create","update","delete","post","void","approve","reject","login"].map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Waktu</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Aktor</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Aksi</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Tabel</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Record ID</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending ? (<TableRow><TableCell colSpan={6}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                  <TableRow><TableCell colSpan={6}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
                ) : rows.length === 0 ? (
                  <TableRow><TableCell colSpan={6}><EmptyState title="Tidak ada audit log" /></TableCell></TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                      <TableCell className="text-xs">{formatDateTime(row.createdAt)}</TableCell>
                      <TableCell className="text-sm">{row.actor.fullName} <span className="text-muted-foreground">({row.actor.username})</span></TableCell>
                      <TableCell className="text-xs uppercase font-medium">{row.action}</TableCell>
                      <TableCell className="text-xs">{row.tableName}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{row.recordId.slice(0,8)}…</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.ipAddress ?? "—"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <PaginationControls meta={meta} page={page} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}