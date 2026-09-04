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

interface PriceListValues {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
}

interface PriceListFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: PriceListValues | null;
  onSaved: () => void;
}

export default function PriceListFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: PriceListFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Daftar Harga" : "Tambah Daftar Harga"}
      description={
        target
          ? `Perbarui daftar harga "${target.name}"`
          : "Isi data daftar harga baru. Mata uang default IDR."
      }
    >
      <PriceListForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function PriceListForm({
  target,
  onSaved,
  onClose,
}: {
  target: PriceListValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [currencyCode, setCurrencyCode] = useState(target?.currencyCode ?? "IDR");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/price-lists/${target.id}`, data);
      }
      return api.post("/price-lists", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Daftar harga diperbarui" : "Daftar harga ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/price-lists"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan daftar harga");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({
      code,
      name,
      currencyCode: currencyCode || "IDR",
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
            placeholder="PL-001"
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
            placeholder="Retail Price"
            className="h-9 text-sm"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="currencyCode" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Mata Uang
        </Label>
        <Input
          id="currencyCode"
          value={currencyCode}
          onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
          placeholder="IDR"
          className="h-9 text-sm"
        />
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
