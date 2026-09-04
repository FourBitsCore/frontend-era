"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

interface CoaFormProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}

export default function CoaFormDialog({
  open,
  onOpenChange,
  onSaved,
}: CoaFormProps) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Tambah Akun" className="max-w-md">
      <CoaForm onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function CoaForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [accountCode, setAccountCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState("");
  const [parentId, setParentId] = useState("");
  const [isHeader, setIsHeader] = useState(false);

  const { data: allAccounts } = useQuery({
    queryKey: ["accounts-flat"],
    queryFn: () => api.get<{id:string; accountCode:string; accountName:string; isHeader:boolean}[]>("/chart-of-accounts?activeOnly=true"),
  });

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/chart-of-accounts", data),
    onSuccess: () => {
      toast.success("Akun ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/chart-of-accounts"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan akun");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveMut.mutate({
      accountCode,
      accountName,
      accountType,
      parentId: parentId || undefined,
      isHeader,
    });
  }

  const valid = accountCode.trim() && accountName.trim() && accountType;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="code" className="text-[11px] uppercase tracking-wide text-muted-foreground">Kode Akun *</Label>
        <Input id="code" value={accountCode} onChange={(e) => setAccountCode(e.target.value)} required placeholder="1-1100" className="h-9 text-sm" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-[11px] uppercase tracking-wide text-muted-foreground">Nama Akun *</Label>
        <Input id="name" value={accountName} onChange={(e) => setAccountName(e.target.value)} required placeholder="Kas di Tangan" className="h-9 text-sm" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="type" className="text-[11px] uppercase tracking-wide text-muted-foreground">Tipe *</Label>
          <Select value={accountType} onValueChange={setAccountType}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Pilih tipe" /></SelectTrigger>
            <SelectContent>
              {["asset","liability","equity","revenue","expense","cost_of_goods_sold"].map((t) => (
                <SelectItem key={t} value={t}>{t.replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="parent" className="text-[11px] uppercase tracking-wide text-muted-foreground">Induk (opsional)</Label>
          <Select value={parentId} onValueChange={setParentId}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Pilih induk" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">— Tidak ada induk —</SelectItem>
              {allAccounts?.filter((a: { isHeader: boolean }) => a.isHeader).map((a: { id: string; accountCode: string; accountName: string }) => (
                <SelectItem key={a.id} value={a.id}>{a.accountCode} — {a.accountName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Input id="isHeader" type="checkbox" checked={isHeader} onChange={(e) => setIsHeader(e.target.checked)} className="w-4 h-4" />
        <Label htmlFor="isHeader" className="text-sm text-muted-foreground">Ini akun header (kelompok)</Label>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={!valid || saveMut.isPending} className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
          {saveMut.isPending ? "Menyimpan…" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}