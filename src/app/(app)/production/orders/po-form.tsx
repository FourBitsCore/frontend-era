"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError, toQueryString } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/erp-types";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

interface BomOption {
  id: string;
  version: string;
  outputQuantity: string;
  finishedVariant: { sku: string; variantName: string | null };
}

interface WarehouseOption {
  id: string;
  code: string;
  name: string;
}

interface ProductionOrderFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function ProductionOrderFormDialog({
  open,
  onOpenChange,
  onSaved,
}: ProductionOrderFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Buat Production Order"
      description="Material dihitung otomatis dari BOM dan quantity."
      className="max-w-lg"
    >
      <ProductionOrderForm
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function ProductionOrderForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [bomId, setBomId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [plannedDate, setPlannedDate] = useState(new Date().toISOString().slice(0, 10));

  const bomsQuery = useQuery({
    queryKey: [...scopedKey(["/bill-of-materials"]), { activeOnly: "true", limit: 100 }],
    queryFn: () =>
      api.get<PaginatedResponse<BomOption>>(
        `/bill-of-materials${toQueryString({ activeOnly: "true", limit: 100 })}`,
      ),
  });
  const warehousesQuery = useQuery({
    queryKey: [...scopedKey(["/warehouses"]), { status: "active", limit: 100 }],
    queryFn: () =>
      api.get<PaginatedResponse<WarehouseOption>>(
        `/warehouses${toQueryString({ status: "active", limit: 100 })}`,
      ),
  });

  const boms = bomsQuery.data?.data ?? [];
  const warehouses = warehousesQuery.data?.data ?? [];

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/production-orders", data),
    onSuccess: () => {
      toast.success("Production order dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/production-orders"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal membuat production order");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({ bomId, warehouseId, quantity, plannedDate });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">BOM *</Label>
        <Select value={bomId} onValueChange={setBomId} required>
          <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Pilih BOM" /></SelectTrigger>
          <SelectContent>
            {boms.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.finishedVariant.sku} v{b.version}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Gudang *</Label>
        <Select value={warehouseId} onValueChange={setWarehouseId} required>
          <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Pilih gudang" /></SelectTrigger>
          <SelectContent>
            {warehouses.map((w) => (
              <SelectItem key={w.id} value={w.id}>{w.code} — {w.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="quantity" className="text-[11px] uppercase tracking-wide text-muted-foreground">Quantity *</Label>
          <Input
            id="quantity"
            type="number"
            min="0.001"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            className="h-9 text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="plannedDate" className="text-[11px] uppercase tracking-wide text-muted-foreground">Tanggal Rencana *</Label>
          <Input
            id="plannedDate"
            type="date"
            value={plannedDate}
            onChange={(e) => setPlannedDate(e.target.value)}
            required
            className="h-9 text-sm"
          />
        </div>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button
          type="submit"
          disabled={!bomId || !warehouseId || !quantity.trim() || !plannedDate || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Buat"}
        </Button>
      </div>
    </form>
  );
}
