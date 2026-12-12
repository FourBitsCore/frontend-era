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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export interface WorkCenterValues {
  id: string;
  code: string;
  name: string;
  hourlyCost: string;
  status: string;
}

interface WorkCenterFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: WorkCenterValues | null;
  onSaved: () => void;
}

export default function WorkCenterFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: WorkCenterFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Work Center" : "Tambah Work Center"}
      description={
        target
          ? `Perbarui "${target.name}"`
          : "Pusat biaya produksi dengan biaya per jam."
      }
      className="max-w-lg"
    >
      <WorkCenterForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function WorkCenterForm({
  target,
  onSaved,
  onClose,
}: {
  target: WorkCenterValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [hourlyCost, setHourlyCost] = useState(target?.hourlyCost ?? "0");
  const [status, setStatus] = useState(target?.status ?? "active");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) return api.put(`/work-centers/${target.id}`, data);
      return api.post("/work-centers", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Work center diperbarui" : "Work center ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/work-centers"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan work center");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEdit) {
      saveHandler.mutate({ name, hourlyCost, status });
      return;
    }
    saveHandler.mutate({ code, name, hourlyCost });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {!isEdit ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="code" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Kode *
          </Label>
          <Input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="WC-001"
            className="h-9 text-sm"
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Nama *
        </Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Assembly Line A"
          className="h-9 text-sm"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="hourlyCost" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Biaya/Jam *
          </Label>
          <Input
            id="hourlyCost"
            type="number"
            min="0"
            step="any"
            value={hourlyCost}
            onChange={(e) => setHourlyCost(e.target.value)}
            required
            placeholder="150000"
            className="h-9 text-sm"
          />
        </div>
        {isEdit ? (
          <div className="flex flex-col gap-2">
            <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Status
            </Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Non-aktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={(!isEdit && !code.trim()) || !name.trim() || !hourlyCost.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
