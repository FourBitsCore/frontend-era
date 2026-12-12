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

export interface UnitFormValues {
  id?: string;
  code: string;
  name: string;
  decimalPlaces: number;
}

interface UnitFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: UnitFormValues | null;
  onSaved: () => void;
}

export default function UnitFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: UnitFormDialogProps) {
  const isEdit = Boolean(target?.id);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Satuan Unit" : "Tambah Satuan Unit"}
      description={
        isEdit
          ? "Perbarui kode, nama, atau presisi desimal unit."
          : "Satuan ukuran global (UOM) untuk produk dan varian."
      }
    >
      <UnitForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function UnitForm({
  target,
  onSaved,
  onClose,
}: {
  target: UnitFormValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [decimalPlaces, setDecimalPlaces] = useState<number>(target?.decimalPlaces ?? 0);

  const saveMutation = useMutation({
    mutationFn: (data: { code: string; name: string; decimalPlaces: number }) => {
      if (target?.id) {
        return api.patch(`/units/${target.id}`, data);
      }
      return api.post("/units", data);
    },
    onSuccess: () => {
      toast.success(target?.id ? "Unit diperbarui" : "Unit ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/units"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan unit");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    saveMutation.mutate({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      decimalPlaces: Number.isFinite(decimalPlaces) ? Math.max(0, Math.min(6, decimalPlaces)) : 0,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="code" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Kode Unit *
          </Label>
          <Input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
            placeholder="PCS"
            className="h-9 text-sm font-mono uppercase"
            autoFocus
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="decimalPlaces" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Presisi Desimal (0-6)
          </Label>
          <Input
            id="decimalPlaces"
            type="number"
            min={0}
            max={6}
            value={decimalPlaces}
            onChange={(e) => setDecimalPlaces(parseInt(e.target.value, 10) || 0)}
            className="h-9 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Nama Lengkap *
        </Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Pieces"
          className="h-9 text-sm"
        />
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || saveMutation.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveMutation.isPending ? "Menyimpan…" : target?.id ? "Simpan Perubahan" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
