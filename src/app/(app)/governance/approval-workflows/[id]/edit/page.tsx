"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import WorkflowFormDialog, { type WorkflowDetail } from "../../workflow-form";

export default function EditWorkflowPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<WorkflowDetail>(
    "/approval-workflows",
    id,
  );
  const back = () => router.push("/governance/approval-workflows");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Workflow tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <WorkflowFormDialog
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
