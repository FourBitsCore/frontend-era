"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PaymentFormDialog from "../payment-form";

export default function NewSupplierPaymentPage() {
  const router = useRouter();
  const back = () => router.push("/purchasing/payments");

  return (
    <FormPageProvider>
      <PaymentFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
