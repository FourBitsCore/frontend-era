"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import UnitFormDialog from "../unit-form";

export default function NewUnitPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/units");

  return (
    <FormPageProvider>
      <UnitFormDialog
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
