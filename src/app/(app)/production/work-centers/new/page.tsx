"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import WorkCenterFormDialog from "../wc-form";

export default function NewWorkCenterPage() {
  const router = useRouter();
  const back = () => router.push("/production/work-centers");

  return (
    <FormPageProvider>
      <WorkCenterFormDialog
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
