"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const DOCUMENT_TYPES = [
  { value: "quotations", label: "Quotation" },
  { value: "sales_orders", label: "Sales Order" },
  { value: "purchase_requests", label: "Purchase Request" },
  { value: "purchase_orders", label: "Purchase Order" },
  { value: "stock_transfers", label: "Stock Transfer" },
  { value: "production_orders", label: "Production Order" },
];

export type WorkflowDetail = {
  id: string;
  documentType: string;
  name: string;
  isActive: boolean;
  steps: {
    stepNumber: number;
    minimumApprovals: number;
    role: { id: string; code: string; name: string } | null;
  }[];
};

type RoleOption = { id: string; code: string; name: string };

interface WorkflowFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: WorkflowDetail | null;
  onSaved: () => void;
}

export default function WorkflowFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: WorkflowFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Workflow" : "Tambah Workflow"}
      description={
        target
          ? `Perbarui langkah persetujuan "${target.name}".`
          : "Tentukan tipe dokumen dan urutan langkah persetujuan."
      }
    >
      <WorkflowForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

type StepInput = { roleId: string; minimumApprovals: string };

function WorkflowForm({
  target,
  onSaved,
  onClose,
}: {
  target: WorkflowDetail | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [documentType, setDocumentType] = useState(target?.documentType ?? "purchase_orders");
  const [name, setName] = useState(target?.name ?? "");
  const [steps, setSteps] = useState<StepInput[]>(
    target && target.steps.length > 0
      ? target.steps.map((s) => ({
          roleId: s.role?.id ?? "",
          minimumApprovals: String(s.minimumApprovals ?? 1),
        }))
      : [{ roleId: "", minimumApprovals: "1" }],
  );

  const { data: roles } = useQuery({
    queryKey: scopedKey(["/roles"]),
    queryFn: () => api.get<RoleOption[]>("/roles"),
  });

  function updateStep(index: number, patch: Partial<StepInput>) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function addStep() {
    setSteps((prev) => [...prev, { roleId: "", minimumApprovals: "1" }]);
  }

  function removeStep(index: number) {
    setSteps((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  const saveMut = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.put(`/approval-workflows/${target.id}`, data);
      }
      return api.post("/approval-workflows", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Workflow diperbarui" : "Workflow ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/approval-workflows"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan workflow");
    },
  });

  const validSteps = steps.filter((s) => s.roleId);
  const canSubmit =
    name.trim().length > 0 && steps.length > 0 && validSteps.length === steps.length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const payloadSteps = steps.map((s) => ({
      roleId: s.roleId,
      minimumApprovals: Math.max(1, Number(s.minimumApprovals) || 1),
    }));
    if (isEdit) {
      saveMut.mutate({ steps: payloadSteps });
    } else {
      saveMut.mutate({ documentType, name: name.trim(), steps: payloadSteps });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tipe Dokumen *
          </Label>
          <Select
            value={documentType}
            onValueChange={setDocumentType}
            disabled={isEdit}
          >
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DOCUMENT_TYPES.map((d) => (
                <SelectItem key={d.value} value={d.value}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="workflowName" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Nama Workflow *
          </Label>
          <Input
            id="workflowName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isEdit}
            required
            placeholder="PO Manager Approval"
            className="h-9 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Langkah Persetujuan
          </Label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={addStep}
          >
            <Plus className="mr-1 size-3.5" weight="light" />
            Langkah
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          {steps.map((step, index) => (
            <div
              key={index}
              className="flex flex-col gap-2 rounded-xl border border-border p-3 dark:border-border sm:flex-row sm:items-end"
            >
              <div className="flex w-8 shrink-0 items-center justify-center text-xs font-semibold text-muted-foreground">
                #{index + 1}
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Role
                </Label>
                <Select
                  value={step.roleId}
                  onValueChange={(v) => updateStep(index, { roleId: v })}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    {(roles ?? []).map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-32 flex-col gap-1.5">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Min. Approver
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={step.minimumApprovals}
                  onChange={(e) => updateStep(index, { minimumApprovals: e.target.value })}
                  className="h-9 text-sm"
                />
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 shrink-0"
                onClick={() => removeStep(index)}
                disabled={steps.length === 1}
              >
                <Trash className="size-4" weight="light" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!canSubmit || saveMut.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveMut.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
