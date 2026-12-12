"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ProductionOrderFormDialog from "../po-form";

export default function NewProductionOrderPage() {
  const router = useRouter();
  const back = () => router.push("/production/orders");

  return (
    <FormPageProvider>
      <ProductionOrderFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
