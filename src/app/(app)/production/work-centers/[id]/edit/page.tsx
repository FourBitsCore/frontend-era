"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import WorkCenterFormDialog, { type WorkCenterValues } from "../../wc-form";

export default function EditWorkCenterPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<WorkCenterValues>(
    "/work-centers",
    id,
  );
  const back = () => router.push("/production/work-centers");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return (
      <EmptyState
        title="Work center tidak ditemukan"
        description="Data gagal dimuat."
      />
    );
  }

  return (
    <FormPageProvider>
      <WorkCenterFormDialog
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
