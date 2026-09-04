"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Plus, Shield } from "@phosphor-icons/react";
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

type UserRow = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  status: string;
  lastLoginAt: string | null;
  companies: { id: string; code: string; name: string }[];
  roles: { roleCode: string; companyId: string | null }[];
};

const ROLE_CODES = ["ADMIN", "MANAGER", "SALES", "PURCHASING", "WAREHOUSE", "ACCOUNTING", "PRODUCTION"];

export default function UsersClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("users:create");
  const canUpdate = hasPermission("users:update");
  const isAdmin = hasPermission("*");

  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<UserRow>({
    path: "/users",
    params: { page, limit: 20, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/users"]) });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tata Kelola"
        title="Pengguna"
        description="Kelola akses pengguna, peran, dan perusahaan."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Tambah Pengguna
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Username</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama Lengkap</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Email</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Perusahaan</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Peran</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={7}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={7}><EmptyState title="Belum ada pengguna" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.username}</TableCell>
                    <TableCell className="font-medium">{row.fullName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.email}</TableCell>
                    <TableCell className="text-xs">
                      {row.companies.map(c => <span key={c.id} className="inline-block mr-1 px-1.5 py-0.5 text-[10px] bg-muted rounded">{c.code}</span>)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.roles.map(r => <span key={r.roleCode} className="inline-block mr-1 px-1.5 py-0.5 text-[10px] bg-blue-50 text-blue-700 rounded">{r.roleCode}{r.companyId ? ` (${r.companyId.slice(0,4)})` : " (Global)"}</span>)}
                    </TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {isAdmin && canUpdate && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem className="gap-2"><Shield className="size-3.5" weight="light" /> Kelola Peran</DropdownMenuItem>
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
    </div>
  );
}