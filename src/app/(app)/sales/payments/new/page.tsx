"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PaymentFormDialog from "../payment-form";

export default function NewPaymentPage() {
  const router = useRouter();
  const back = () => router.push("/sales/payments");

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
