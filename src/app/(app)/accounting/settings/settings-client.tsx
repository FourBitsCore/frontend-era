"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

const SETTING_FIELDS = [
  { key: "arAccountId", label: "Piutang Usaha (AR)" },
  { key: "apAccountId", label: "Hutang Usaha (AP)" },
  { key: "revenueAccountId", label: "Pendapatan" },
  { key: "taxAccountId", label: "Pajak" },
  { key: "cogsAccountId", label: "HPP" },
  { key: "inventoryAccountId", label: "Persediaan" },
  { key: "cashAccountId", label: "Kas" },
  { key: "grIrAccountId", label: "GR/IR (Barang Diterima Belum Difaktur)" },
] as const;

export default function SettingsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canUpdate = hasPermission("accounting_settings:update");

  const [formData, setFormData] = useState<Record<string, string>>({});

  const { data: settings } = useQuery({
    queryKey: scopedKey(["/accounting-settings"]),
    queryFn: () => api.get("/accounting-settings"),
  });

  const { data: accounts } = useQuery({
    queryKey: ["accounts-flat"],
    queryFn: () => api.get<{id:string; accountCode:string; accountName:string}[]>("/chart-of-accounts?activeOnly=true"),
  });

  const updateMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.put("/accounting-settings", data),
    onSuccess: () => {
      toast.success("Pengaturan diperbarui");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/accounting-settings"]) });
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pengaturan");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateMut.mutate(formData);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Pengaturan Akuntansi"
        description="Pemetaan akun untuk jurnal otomatis. Hanya akun yang relevan yang ditampilkan."
      />

      <div className="rounded-xl border border-black/5 bg-card p-6 dark:border-white/[0.08]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {SETTING_FIELDS.map((field) => (
            <div key={field.key} className="flex flex-col gap-2">
              <Label htmlFor={field.key} className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {field.label}
              </Label>
              <Select
                value={formData[field.key] || ""}
                onValueChange={(v) => setFormData((prev) => ({ ...prev, [field.key]: v }))}
              >
                <SelectTrigger className="h-9"><SelectValue placeholder="Pilih akun" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">— Tidak dipilih —</SelectItem>
                  {accounts?.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.accountCode} — {a.accountName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div className="pt-4 flex justify-end gap-2">
            <Button
              type="submit"
              disabled={!canUpdate || updateMut.isPending}
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
            >
              {updateMut.isPending ? "Menyimpan…" : "Simpan Pengaturan"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}