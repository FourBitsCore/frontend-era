"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import CoaFormDialog from "../coa-form";

export default function NewAccountPage() {
  const router = useRouter();
  const back = () => router.push("/accounting/chart-of-accounts");

  return (
    <FormPageProvider>
      <CoaFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
