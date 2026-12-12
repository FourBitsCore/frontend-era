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

interface TaxValues {
  id: string;
  code: string;
  name: string;
  rate: string;
  isInclusive: boolean;
}

interface TaxFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: TaxValues | null;
  onSaved: () => void;
}

export default function TaxFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: TaxFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Pajak" : "Tambah Pajak"}
      description={
        target
          ? `Perbarui pajak "${target.name}"`
          : "Isi data pajak baru. Tarif dalam persen."
      }
    >
      <TaxForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function TaxForm({
  target,
  onSaved,
  onClose,
}: {
  target: TaxValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [rate, setRate] = useState(target?.rate ?? "");
  const [isInclusive, setIsInclusive] = useState(target?.isInclusive ?? false);

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/taxes/${target.id}`, data);
      }
      return api.post("/taxes", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Pajak diperbarui" : "Pajak ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/taxes"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pajak");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEdit) {
      saveHandler.mutate({
        name,
        rate: rate || "0",
        isInclusive,
      });
      return;
    }

    saveHandler.mutate({
      code,
      name,
      rate: rate || "0",
      isInclusive,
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
            placeholder="PPN"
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
            placeholder="PPN 11%"
            className="h-9 text-sm"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="rate" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tarif (%) *
          </Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="any"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            required
            placeholder="11"
            className="h-9 text-sm"
          />
        </div>
        <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={isInclusive}
            onChange={(e) => setIsInclusive(e.target.checked)}
            className="size-4"
          />
          Harga sudah termasuk pajak (inklusif)
        </label>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || !rate.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
