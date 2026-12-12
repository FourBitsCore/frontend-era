"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, FolderSimple, FolderOpen, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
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
import CategoryFormDialog, { CategoryFormValues } from "./category-form";

type Category = {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
  status: string;
};

export default function CategoriesClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("products:create");
  const canUpdate = hasPermission("products:update");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CategoryFormValues | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Category | null>(null);

  const { data: rawCategories, isPending, error, refetch } = useQuery<{ data: Category[] } | Category[] | { items: Category[] }>({
    queryKey: scopedKey(["/product-categories"]),
    queryFn: () => api.get("/product-categories?limit=100"),
  });

  const categories: Category[] = Array.isArray(rawCategories)
    ? rawCategories
    : (rawCategories as { data?: Category[] })?.data ?? [];

  const byId = new Map(categories.map((c) => [c.id, c]));
  function parentName(c: Category): string {
    if (!c.parentId) return "—";
    const p = byId.get(c.parentId);
    return p ? `${p.code} · ${p.name}` : "—";
  }

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: Category) {
    setEditTarget({ id: row.id, code: row.code, name: row.name, parentId: row.parentId });
    setDialogOpen(true);
  }

  function onSaved() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/product-categories"]) });
  }

  const deactivateMut = useMutation({
    mutationFn: (cat: Category) =>
      api.patch(`/product-categories/${cat.id}`, { status: "inactive" }),
    onSuccess: () => {
      toast.success("Kategori dinonaktifkan");
      onSaved();
      setDeactivateTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menonaktifkan kategori");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Kategori Produk"
        description="Hierarki kategori produk untuk pengelompokan. Kategori dapat memiliki induk."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              Tambah kategori
            </Button>
          ) : null
        }
      />

      <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Induk</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-9 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <SkeletonRows count={4} />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                    <span>Gagal memuat data kategori.</span>
                    <Button size="sm" variant="outline" onClick={() => refetch()}>
                      Muat ulang
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState
                    icon={<FolderOpen className="size-5" weight="light" />}
                    title="Belum ada kategori"
                    description="Tambah kategori pertama untuk mengelompokkan produk."
                  />
                </TableCell>
              </TableRow>
            ) : (
              categories.map((row) => (
                <TableRow
                  key={row.id}
                  className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                >
                  <TableCell className="font-mono text-xs font-medium tabular-nums">
                    {row.code}
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    <span className="flex items-center gap-2">
                      <FolderSimple className="size-4 text-muted-foreground" weight="light" />
                      {row.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {parentName(row)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8">
                          <DotsThreeVertical className="size-4" weight="light" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        {canUpdate ? (
                          <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                            <PencilSimple className="size-3.5" weight="light" />
                            Edit
                          </DropdownMenuItem>
                        ) : null}
                        {canUpdate && row.status === "active" ? (
                          <DropdownMenuItem
                            onSelect={() => setDeactivateTarget(row)}
                            className="gap-2 text-destructive focus:text-destructive"
                          >
                            <TrashSimple className="size-3.5" weight="light" />
                            Non-aktifkan
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        categories={categories}
        onSaved={onSaved}
      />

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(o) => {
          if (!o) setDeactivateTarget(null);
        }}
        title="Non-aktifkan Kategori"
        description={`Yakin ingin menonaktifkan kategori "${deactivateTarget?.name ?? ""}"? Kategori tidak dapat dipilih untuk produk baru.`}
        confirmLabel="Non-aktifkan"
        onConfirm={() => {
          if (deactivateTarget) deactivateMut.mutate(deactivateTarget);
        }}
        loading={deactivateMut.isPending}
      />
    </div>
  );
}
