"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Brand = {
  id: string;
  name: string;
};

export default function BrandsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("products:create");

  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: brands = [], isPending, error, refetch } = useQuery<Brand[]>({
    queryKey: scopedKey(["/brands"]),
    queryFn: () => api.get("/brands"),
  });

  function onSaved() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/brands"]) });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Katalog"
        title="Brand"
        description="Merek produk. Setelah dibuat, brand dipakai di form produk."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={() => setDialogOpen(true)}
            >
              Tambah brand
            </Button>
          ) : null
        }
      />

      <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[11px] uppercase tracking-wide">Nama Brand</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell>
                  <SkeletonRows count={4} />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell>
                  <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                    <span>Gagal memuat data brand.</span>
                    <Button size="sm" variant="outline" onClick={() => refetch()}>
                      Muat ulang
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : brands.length === 0 ? (
              <TableRow>
                <TableCell>
                  <EmptyState
                    icon={<Star className="size-5" weight="light" />}
                    title="Belum ada brand"
                    description="Tambah brand pertama untuk produk Anda."
                  />
                </TableCell>
              </TableRow>
            ) : (
              brands.map((row) => (
                <TableRow
                  key={row.id}
                  className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                >
                  <TableCell className="text-sm font-medium">{row.name}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Tambah Brand"
        description="Nama merek produk."
      >
        <BrandForm
          key="new"
          onSaved={onSaved}
          onClose={() => setDialogOpen(false)}
        />
      </FormDialog>
    </div>
  );
}

function BrandForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/brands", data),
    onSuccess: () => {
      toast.success("Brand ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/brands"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan brand");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({ name });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Nama *
        </Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Samsung"
          className="h-9 text-sm"
        />
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!name.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
