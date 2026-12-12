"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import BranchFormDialog, { type BranchFormValues } from "../../branch-form";

export default function EditBranchPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<BranchFormValues>(
    "/branches",
    id,
    { getById: false },
  );
  const back = () => router.push("/governance/branches");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Cabang tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <BranchFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={data}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
