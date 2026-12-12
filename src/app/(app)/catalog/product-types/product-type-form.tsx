"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ProductTypeValues {
  id: string;
  companyId: string | null;
  code: string;
  name: string;
  description: string | null;
  isStockable: boolean;
  isService: boolean;
  hasVariants: boolean;
  hasBom: boolean;
  status: string;
}

interface ProductTypeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ProductTypeValues | null;
  onSaved: () => void;
}

export default function ProductTypeFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: ProductTypeFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Tipe Produk" : "Tambah Tipe Produk"}
      description={
        target ? `Perbarui tipe produk "${target.name}"` : "Isi data tipe produk baru."
      }
    >
      <ProductTypeForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function ProductTypeForm({
  target,
  onSaved,
  onClose,
}: {
  target: ProductTypeValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [description, setDescription] = useState(target?.description ?? "");
  const [isStockable, setIsStockable] = useState(target?.isStockable ?? true);
  const [isService, setIsService] = useState(target?.isService ?? false);
  const [hasVariants, setHasVariants] = useState(target?.hasVariants ?? false);
  const [hasBom, setHasBom] = useState(target?.hasBom ?? false);

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/product-types/${target.id}`, data);
      }
      return api.post("/product-types", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Tipe produk diperbarui" : "Tipe produk ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/product-types"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan tipe produk");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEdit) {
      saveHandler.mutate({
        name,
        description: description || undefined,
        isStockable,
        isService,
        hasVariants,
        hasBom,
      });
      return;
    }

    saveHandler.mutate({
      code,
      name,
      description: description || undefined,
      isStockable,
      isService,
      hasVariants,
      hasBom,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="code" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Kode *
          </Label>
          <Input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            disabled={isEdit}
            placeholder="SPAREPART"
            className="h-9 text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Nama *
          </Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Suku Cadang"
            className="h-9 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Deskripsi
        </Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Deskripsi singkat tipe produk"
          className="min-h-16 text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isStockable}
            onChange={(e) => setIsStockable(e.target.checked)}
            className="size-4"
          />
          Punya stok (trackable)
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isService}
            onChange={(e) => setIsService(e.target.checked)}
            className="size-4"
          />
          Jasa (non-stok)
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={hasVariants}
            onChange={(e) => setHasVariants(e.target.checked)}
            className="size-4"
          />
          Punya varian
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={hasBom}
            onChange={(e) => setHasBom(e.target.checked)}
            className="size-4"
          />
          Punya BOM
        </label>
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}