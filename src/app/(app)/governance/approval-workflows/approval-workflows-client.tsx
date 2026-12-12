"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, Power, Plus } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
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
import { DOCUMENT_TYPES, type WorkflowDetail } from "./workflow-form";

type WorkflowRow = WorkflowDetail & {
  createdAt: string;
  _count: { steps: number };
};

const DOC_LABEL = new Map(DOCUMENT_TYPES.map((d) => [d.value, d.label]));

export default function ApprovalWorkflowsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("approval_workflows:create");
  const canUpdate = hasPermission("approval_workflows:update");

  const [page, setPage] = useState(1);
  const [documentType, setDocumentType] = useState("");

  const { rows, meta, isPending, error, refetch } = usePaginatedList<WorkflowRow>({
    path: "/approval-workflows",
    params: {
      page,
      limit: 20,
      sort: "documentType:asc",
      documentType: documentType || undefined,
    },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/approval-workflows"]) });
  }

  const toggleMut = useMutation({
    mutationFn: (row: WorkflowRow) =>
      api.put(`/approval-workflows/${row.id}`, { isActive: !row.isActive }),
    onSuccess: () => {
      toast.success("Status workflow diperbarui");
      invalidate();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui status");
    },
  });

  function openCreate() {
    router.push("/governance/approval-workflows/new");
  }

  function openEdit(row: WorkflowRow) {
    router.push(`/governance/approval-workflows/${row.id}/edit`);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tata Kelola"
        title="Workflow Persetujuan"
        description="Atur langkah persetujuan per tipe dokumen untuk perusahaan aktif."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              <Plus className="mr-1 size-3.5" weight="light" />
              Tambah workflow
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="w-full sm:w-56">
          <Select
            value={documentType || "__all"}
            onValueChange={(v) => {
              setDocumentType(v === "__all" ? "" : v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Semua tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">Semua tipe dokumen</SelectItem>
              {DOCUMENT_TYPES.map((d) => (
                <SelectItem key={d.value} value={d.value}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Tipe Dokumen</TableHead>
                <TableHead>Langkah</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Dibuat</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <SkeletonRows count={5} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <LoadError description="Gagal memuat workflow." onRetry={() => refetch()} />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState
                      title="Belum ada workflow"
                      description="Tambahkan workflow untuk mengaktifkan persetujuan dokumen."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                  >
                    <TableCell className="text-sm font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs">
                      {DOC_LABEL.get(row.documentType) ?? row.documentType}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-wrap gap-1">
                        {row.steps.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          row.steps.map((s) => (
                            <span
                              key={s.stepNumber}
                              className="inline-flex items-center rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium"
                            >
                              {s.role?.code ?? "ANY"} ×{s.minimumApprovals}
                            </span>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.isActive ? "active" : "inactive"} />
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(row.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      {canUpdate ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <DotsThreeVertical className="size-4" weight="light" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                              <PencilSimple className="size-3.5" weight="light" />
                              Edit langkah
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => toggleMut.mutate(row)}
                              className="gap-2"
                            >
                              <Power className="size-3.5" weight="light" />
                              {row.isActive ? "Non-aktifkan" : "Aktifkan"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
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
