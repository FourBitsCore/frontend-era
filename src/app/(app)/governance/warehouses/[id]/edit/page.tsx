"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import WarehouseFormDialog, {
  type BranchOption,
  type WarehouseFormValues,
} from "../../warehouse-form";

export default function EditWarehousePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<WarehouseFormValues>("/warehouses", id);

  const { data: rawBranches } = useQuery<{ data: BranchOption[] } | BranchOption[]>({
    queryKey: scopedKey(["/branches"]),
    queryFn: () => api.get("/branches?limit=100"),
  });

  const branches: BranchOption[] = Array.isArray(rawBranches)
    ? rawBranches
    : (rawBranches?.data ?? []);

  const back = () => router.push("/governance/warehouses");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Gudang tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <WarehouseFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={data}
        branches={branches}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
