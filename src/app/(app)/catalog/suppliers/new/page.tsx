"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import SupplierFormDialog from "../supplier-form";

export default function NewSupplierPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/suppliers");

  return (
    <FormPageProvider>
      <SupplierFormDialog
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
