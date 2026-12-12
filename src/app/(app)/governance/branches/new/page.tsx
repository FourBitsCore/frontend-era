"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import BranchFormDialog from "../branch-form";

export default function NewBranchPage() {
  const router = useRouter();
  const back = () => router.push("/governance/branches");

  return (
    <FormPageProvider>
      <BranchFormDialog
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
