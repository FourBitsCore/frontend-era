"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import TaxFormDialog from "../tax-form";

export default function NewTaxPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/taxes");

  return (
    <FormPageProvider>
      <TaxFormDialog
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
