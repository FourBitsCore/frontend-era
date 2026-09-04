"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdjustmentFormDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Catat Penyesuaian Stok"
      description="Tambah atau kurangi stok secara manual. Transaksi bersifat permanen."
    >
      <AdjustmentForm onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function AdjustmentForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const [warehouseId, setWarehouseId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [notes, setNotes] = useState("");

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.post("/stock-transactions/adjustments", data),
    onSuccess: () => {
      toast.success("Penyesuaian stok dicatat");
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan penyesuaian");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveMut.mutate({
      warehouseId,
      variantId,
      quantity: quantity || "0",
      unitCost: unitCost || "0",
      notes: notes || undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="warehouseId" className="text-[11px] uppercase tracking-wide text-muted-foreground">ID Gudang *</Label>
        <Input id="warehouseId" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required placeholder="UUID gudang" className="h-9 text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="variantId" className="text-[11px] uppercase tracking-wide text-muted-foreground">ID Varian *</Label>
        <Input id="variantId" value={variantId} onChange={(e) => setVariantId(e.target.value)} required placeholder="UUID varian produk" className="h-9 text-sm" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="quantity" className="text-[11px] uppercase tracking-wide text-muted-foreground">Kuantitas *</Label>
          <Input id="quantity" value={quantity} onChange={(e) => setQuantity(e.target.value)} required placeholder="50 atau -10" className="h-9 text-sm" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="unitCost" className="text-[11px] uppercase tracking-wide text-muted-foreground">Biaya per Unit</Label>
          <Input id="unitCost" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="3500000" className="h-9 text-sm" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="notes" className="text-[11px] uppercase tracking-wide text-muted-foreground">Catatan</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alasan penyesuaian…" className="text-sm" rows={2} />
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={!warehouseId.trim() || !variantId.trim() || !quantity.trim() || saveMut.isPending} className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
          {saveMut.isPending ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    </form>
  );
}