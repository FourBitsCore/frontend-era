"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import WarehouseFormDialog, { type BranchOption } from "../warehouse-form";

export default function NewWarehousePage() {
  const router = useRouter();
  const back = () => router.push("/governance/warehouses");

  const { data: rawBranches } = useQuery<{ data: BranchOption[] } | BranchOption[]>({
    queryKey: scopedKey(["/branches"]),
    queryFn: () => api.get("/branches?limit=100"),
  });

  const branches: BranchOption[] = Array.isArray(rawBranches)
    ? rawBranches
    : (rawBranches?.data ?? []);

  return (
    <FormPageProvider>
      <WarehouseFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={null}
        branches={branches}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
