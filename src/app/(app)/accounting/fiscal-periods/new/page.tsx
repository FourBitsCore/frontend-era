"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PeriodFormDialog from "../period-form";

export default function NewFiscalPeriodPage() {
  const router = useRouter();
  const back = () => router.push("/accounting/fiscal-periods");

  return (
    <FormPageProvider>
      <PeriodFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
