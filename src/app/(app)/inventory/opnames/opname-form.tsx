"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function OpnameFormDialog({
  open,
  onOpenChange,
  onSaved,
}: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Buat Opname Stok" className="max-w-xl">
      <OpnameForm onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function OpnameForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [warehouseId, setWarehouseId] = useState("");
  const [opnameDate, setOpnameDate] = useState("");
  const [variantIds, setVariantIds] = useState<string[]>([""])

  function addVariant() { setVariantIds((prev) => [...prev, ""]); }
  function removeVariant(i: number) { setVariantIds((prev) => prev.filter((_, idx) => idx !== i)); }
  function updateVariant(i: number, v: string) { setVariantIds((prev) => prev.map((val, idx) => idx === i ? v : val)); }

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/stock-opnames", data),
    onSuccess: () => {
      toast.success("Opname dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-opnames"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal membuat opname");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveMut.mutate({
      warehouseId,
      opnameDate,
      items: variantIds.filter(Boolean).map((v) => ({ variantId: v })),
    });
  }

  const valid = warehouseId.trim() && opnameDate && variantIds.some(Boolean);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="wh" className="text-[11px] uppercase tracking-wide text-muted-foreground">ID Gudang *</Label>
        <Input id="wh" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required placeholder="UUID gudang" className="h-9 text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="date" className="text-[11px] uppercase tracking-wide text-muted-foreground">Tanggal Opname *</Label>
        <Input id="date" type="date" value={opnameDate} onChange={(e) => setOpnameDate(e.target.value)} required className="h-9 text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Varian yang dihitung</Label>
        {variantIds.map((v, i) => (
          <div key={i} className="flex gap-2">
            <Input value={v} onChange={(e) => updateVariant(i, e.target.value)} placeholder="UUID varian" className="h-9 flex-1 text-sm" />
            {variantIds.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" onClick={() => removeVariant(i)}>
                <Minus className="size-4" weight="light" />
              </Button>
            )}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={addVariant} className="self-start rounded-full">
          <Plus className="mr-1.5 size-3.5" weight="light" />Tambah varian
        </Button>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={!valid || saveMut.isPending} className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
          {saveMut.isPending ? "Menyimpan…" : "Buat Opname"}
        </Button>
      </div>
    </form>
  );
}