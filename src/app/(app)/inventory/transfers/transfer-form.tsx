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

interface TransferItem { variantId: string; quantity: string }

export default function TransferFormDialog({
  open,
  onOpenChange,
  onSaved,
}: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Buat Transfer Stok" className="max-w-2xl">
      <TransferForm onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function TransferForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [fromWarehouseId, setFromWarehouseId] = useState("");
  const [toWarehouseId, setToWarehouseId] = useState("");
  const [transferDate, setTransferDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<TransferItem[]>([{ variantId: "", quantity: "" }]);

  function addItem() { setItems((prev) => [...prev, { variantId: "", quantity: "" }]); }
  function removeItem(i: number) { setItems((prev) => prev.filter((_, idx) => idx !== i)); }
  function updateItem(i: number, field: keyof TransferItem, value: string) {
    setItems((prev) => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  }

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/stock-transfers", data),
    onSuccess: () => {
      toast.success("Transfer stok dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-transfers"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal membuat transfer");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveMut.mutate({
      fromWarehouseId,
      toWarehouseId,
      transferDate,
      notes: notes || undefined,
      items: items.filter((it) => it.variantId.trim()).map((it) => ({
        variantId: it.variantId,
        quantity: it.quantity || "1",
      })),
    });
  }

  const valid = fromWarehouseId.trim() && toWarehouseId.trim() && transferDate && items.some((it) => it.variantId.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="from" className="text-[11px] uppercase tracking-wide text-muted-foreground">ID Gudang Asal *</Label>
          <Input id="from" value={fromWarehouseId} onChange={(e) => setFromWarehouseId(e.target.value)} required placeholder="UUID gudang asal" className="h-9 text-sm" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="to" className="text-[11px] uppercase tracking-wide text-muted-foreground">ID Gudang Tujuan *</Label>
          <Input id="to" value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} required placeholder="UUID gudang tujuan" className="h-9 text-sm" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="date" className="text-[11px] uppercase tracking-wide text-muted-foreground">Tanggal Transfer *</Label>
        <Input id="date" type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} required className="h-9 text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Item</Label>
        {items.map((item, i) => (
          <div key={i} className="flex gap-2">
            <Input value={item.variantId} onChange={(e) => updateItem(i, "variantId", e.target.value)} placeholder="UUID varian" className="h-9 flex-1 text-sm" />
            <Input value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} placeholder="Qty" className="h-9 w-24 text-sm" />
            {items.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" onClick={() => removeItem(i)}>
                <Minus className="size-4" weight="light" />
              </Button>
            )}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={addItem} className="self-start rounded-full">
          <Plus className="mr-1.5 size-3.5" weight="light" />Tambah item
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="notes" className="text-[11px] uppercase tracking-wide text-muted-foreground">Catatan</Label>
        <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opsional…" className="h-9 text-sm" />
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={!valid || saveMut.isPending} className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
          {saveMut.isPending ? "Menyimpan…" : "Buat Transfer"}
        </Button>
      </div>
    </form>
  );
}