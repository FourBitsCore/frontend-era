"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DotsThreeVertical, Shield } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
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

export default function UsersClient() {
  const router = useRouter();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("users:create");
  const canUpdate = hasPermission("users:update");
  const isAdmin = hasPermission("*");

  const [page, setPage] = useState(1);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<UserRow>({
    path: "/users",
    params: { page, limit: 20, sort: "createdAt:desc" },
  });

  function openCreate() {
    router.push("/governance/users/new");
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tata Kelola"
        title="Pengguna"
        description="Kelola akses pengguna, peran, dan perusahaan."
        actions={
          canCreate ? (
            <Button size="sm" onClick={openCreate} className="rounded-full active:scale-[0.98]">
              Tambah Pengguna
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Nama Lengkap</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Perusahaan</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={7}><LoadError onRetry={() => refetch()} /></TableCell></TableRow>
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
