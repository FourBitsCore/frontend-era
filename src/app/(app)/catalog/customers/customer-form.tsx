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

interface CustomerValues {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  creditLimit: string;
}

interface CustomerFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: CustomerValues | null;
  onSaved: () => void;
}

export default function CustomerFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: CustomerFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Pelanggan" : "Tambah Pelanggan"}
      description={
        target
          ? `Perbarui data "${target.name}"`
          : "Isi data pelanggan baru. Kode harus unik dalam perusahaan."
      }
    >
      <CustomerForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function CustomerForm({
  target,
  onSaved,
  onClose,
}: {
  target: CustomerValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [email, setEmail] = useState(target?.email ?? "");
  const [phone, setPhone] = useState(target?.phone ?? "");
  const [address, setAddress] = useState(target?.address ?? "");
  const [taxNumber, setTaxNumber] = useState(target?.taxNumber ?? "");
  const [creditLimit, setCreditLimit] = useState(target?.creditLimit ?? "0");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/customers/${target.id}`, data);
      }
      return api.post("/customers", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Pelanggan diperbarui" : "Pelanggan ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/customers"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pelanggan");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEdit) {
      saveHandler.mutate({
        name,
        email: email || undefined,
        phone: phone || undefined,
        address: address || undefined,
        taxNumber: taxNumber || undefined,
        creditLimit: creditLimit || "0",
      });
      return;
    }

    saveHandler.mutate({
      code,
      name,
      email: email || undefined,
      phone: phone || undefined,
      address: address || undefined,
      taxNumber: taxNumber || undefined,
      creditLimit: creditLimit || "0",
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="C-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="PT Maju Jaya" />
      </div>
      <FormField label="Email" id="email" type="email" value={email} onChange={setEmail} placeholder="info@majujaya.com" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Telepon" id="phone" value={phone} onChange={setPhone} placeholder="021-999999" />
        <FormField label="NPWP" id="taxNumber" value={taxNumber} onChange={setTaxNumber} placeholder="9876543210" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="address" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Alamat
        </Label>
        <Input
          id="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Jl. Thamrin No. 20"
          className="h-9 text-sm"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="creditLimit" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Limit Kredit (IDR)
        </Label>
        <Input
          id="creditLimit"
          type="number"
          min="0"
          value={creditLimit}
          onChange={(e) => setCreditLimit(e.target.value)}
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

function FormField({
  label,
  id,
  type = "text",
  value,
  onChange,
  required,
  disabled,
  placeholder,
}: {
  label: string;
  id: string;
  type?: string;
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
        type={type}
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