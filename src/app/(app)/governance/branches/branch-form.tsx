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

export interface BranchFormValues {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
}

interface BranchFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: BranchFormValues | null;
  onSaved: () => void;
}

export default function BranchFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: BranchFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Cabang" : "Tambah Cabang"}
      description={
        target
          ? `Perbarui data cabang "${target.name}".`
          : "Isi data cabang baru untuk perusahaan aktif."
      }
      className="max-w-2xl"
    >
      <BranchForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function BranchForm({
  target,
  onSaved,
  onClose,
}: {
  target: BranchFormValues | null;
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

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/branches/${target.id}`, data);
      }
      return api.post("/branches", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Cabang diperbarui" : "Cabang ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/branches"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan cabang");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      name,
      email: email || undefined,
      phone: phone || undefined,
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
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="CBG-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="Cabang Jakarta" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Email" id="email" type="email" value={email} onChange={setEmail} placeholder="jakarta@deral.id" />
        <FormField label="Telepon" id="phone" value={phone} onChange={setPhone} placeholder="021-0000000" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="address" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Alamat
        </Label>
        <Textarea
          id="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Alamat lengkap cabang"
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
