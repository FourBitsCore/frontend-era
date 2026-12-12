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

export interface BrandFormValues {
  id?: string;
  name: string;
}

interface BrandFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BrandFormValues | null;
  onSaved: () => void;
}

export default function BrandFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: BrandFormDialogProps) {
  const isEdit = Boolean(target?.id);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Brand" : "Tambah Brand"}
      description={
        isEdit
          ? "Perbarui nama merek produk."
          : "Nama merek produk. Setelah dibuat, brand dipakai di form produk."
      }
    >
      <BrandForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function BrandForm({
  target,
  onSaved,
  onClose,
}: {
  target: BrandFormValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(target?.name ?? "");

  const saveMutation = useMutation({
    mutationFn: (data: { name: string }) => {
      if (target?.id) {
        return api.patch(`/brands/${target.id}`, data);
      }
      return api.post("/brands", data);
    },
    onSuccess: () => {
      toast.success(target?.id ? "Brand diperbarui" : "Brand ditambahkan");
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
    if (!name.trim()) return;
    saveMutation.mutate({ name: name.trim() });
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
          autoFocus
        />
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!name.trim() || saveMutation.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveMutation.isPending ? "Menyimpan…" : target?.id ? "Simpan Perubahan" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
