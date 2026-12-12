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

export interface CompanyFormValues {
  id: string;
  code: string;
  name: string;
  legalName: string | null;
  taxNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  currencyCode: string;
}

interface CompanyFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: CompanyFormValues | null;
  onSaved: () => void;
}

export default function CompanyFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: CompanyFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Perusahaan" : "Tambah Perusahaan"}
      description={
        target
          ? `Perbarui data "${target.name}".`
          : "Isi data perusahaan baru. Data terisolasi per perusahaan."
      }
      className="max-w-2xl"
    >
      <CompanyForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function CompanyForm({
  target,
  onSaved,
  onClose,
}: {
  target: CompanyFormValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [legalName, setLegalName] = useState(target?.legalName ?? "");
  const [taxNumber, setTaxNumber] = useState(target?.taxNumber ?? "");
  const [email, setEmail] = useState(target?.email ?? "");
  const [phone, setPhone] = useState(target?.phone ?? "");
  const [address, setAddress] = useState(target?.address ?? "");
  const [currencyCode, setCurrencyCode] = useState(target?.currencyCode ?? "IDR");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/companies/${target.id}`, data);
      }
      return api.post("/companies", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Perusahaan diperbarui" : "Perusahaan ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/companies"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan perusahaan");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      name,
      legalName: legalName || undefined,
      taxNumber: taxNumber || undefined,
      email: email || undefined,
      phone: phone || undefined,
      address: address || undefined,
    };
    if (!isEdit) {
      payload.code = code;
      payload.currencyCode = currencyCode;
    }
    saveHandler.mutate(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="PRSH-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="PT Deral Indonesia" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Nama Legal" id="legalName" value={legalName} onChange={setLegalName} placeholder="PT Deral Indonesia" />
        <FormField label="NPWP" id="taxNumber" value={taxNumber} onChange={setTaxNumber} placeholder="01.234.567.8-901.000" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="Email" id="email" type="email" value={email} onChange={setEmail} placeholder="admin@deral.id" />
        <FormField label="Telepon" id="phone" value={phone} onChange={setPhone} placeholder="021-0000000" />
        <FormField label="Mata Uang *" id="currencyCode" value={currencyCode} onChange={setCurrencyCode} required disabled={isEdit} placeholder="IDR" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="address" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Alamat
        </Label>
        <Textarea
          id="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Alamat lengkap perusahaan"
          className="min-h-16 text-sm"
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
