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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface WarehouseFormValues {
  id: string;
  code: string;
  name: string;
  branchId: string | null;
  address: string | null;
}

export interface BranchOption {
  id: string;
  code: string;
  name: string;
}

interface WarehouseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: WarehouseFormValues | null;
  branches: BranchOption[];
  onSaved: () => void;
}

export default function WarehouseFormDialog({
  open,
  onOpenChange,
  target,
  branches,
  onSaved,
}: WarehouseFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Gudang" : "Tambah Gudang"}
      description={
        target
          ? `Perbarui data gudang "${target.name}".`
          : "Isi data gudang baru. Setiap gudang milik satu cabang."
      }
      className="max-w-2xl"
    >
      <WarehouseForm
        key={target?.id ?? "new"}
        target={target}
        branches={branches}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function WarehouseForm({
  target,
  branches,
  onSaved,
  onClose,
}: {
  target: WarehouseFormValues | null;
  branches: BranchOption[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [branchId, setBranchId] = useState(target?.branchId ?? "");
  const [address, setAddress] = useState(target?.address ?? "");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/warehouses/${target.id}`, data);
      }
      return api.post("/warehouses", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Gudang diperbarui" : "Gudang ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/warehouses"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan gudang");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      name,
      branchId: branchId || undefined,
      address: address || undefined,
    };
    if (!isEdit) {
      payload.code = code;
    }
    saveHandler.mutate(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="GDG-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="Gudang Utama" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="branchId" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Cabang *
        </Label>
        <Select value={branchId} onValueChange={setBranchId}>
          <SelectTrigger id="branchId" className="h-9 w-full">
            <SelectValue placeholder="Pilih cabang" />
          </SelectTrigger>
          <SelectContent>
            {branches.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.code} · {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="address" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Alamat
        </Label>
        <Textarea
          id="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Alamat lengkap gudang"
          className="min-h-16 text-sm"
        />
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || !branchId || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}

function FormField({
  label,
  id,
  value,
  onChange,
  required,
  disabled,
  placeholder,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        className="h-9 text-sm"
      />
    </div>
  );
}
