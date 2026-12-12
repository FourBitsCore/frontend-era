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

export interface UserFormValues {
  id: string;
  username: string;
  email: string;
  fullName: string;
}

interface UserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function UserFormDialog({
  open,
  onOpenChange,
  onSaved,
}: UserFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tambah Pengguna"
      description="Buat akun pengguna baru. Peran dan perusahaan diatur terpisah."
      className="max-w-xl"
    >
      <UserForm onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function UserForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/users", data),
    onSuccess: () => {
      toast.success("Pengguna ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/users"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pengguna");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({ username, fullName, email, password });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Username *" id="username" value={username} onChange={setUsername} required placeholder="jdoe" />
        <FormField label="Nama Lengkap *" id="fullName" value={fullName} onChange={setFullName} required placeholder="John Doe" />
      </div>
      <FormField label="Email *" id="email" type="email" value={email} onChange={setEmail} required placeholder="john@deral.id" />
      <FormField label="Kata Sandi *" id="password" type="password" value={password} onChange={setPassword} required placeholder="Minimal 8 karakter" />
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!username.trim() || !fullName.trim() || !email.trim() || password.length < 8 || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Tambah"}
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
