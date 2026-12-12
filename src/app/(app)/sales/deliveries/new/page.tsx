"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import DeliveryFormDialog from "../delivery-form";

export default function NewDeliveryPage() {
  const router = useRouter();
  const back = () => router.push("/sales/deliveries");

  return (
    <FormPageProvider>
      <DeliveryFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
