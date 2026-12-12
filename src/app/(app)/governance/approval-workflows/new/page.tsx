"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import WorkflowFormDialog from "../workflow-form";

export default function NewWorkflowPage() {
  const router = useRouter();
  const back = () => router.push("/governance/approval-workflows");

  return (
    <FormPageProvider>
      <WorkflowFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={null}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
