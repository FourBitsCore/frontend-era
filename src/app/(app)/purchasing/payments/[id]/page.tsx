"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PaymentDetail from "../payment-detail";

export default function SupplierPaymentDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <PaymentDetail
        open
        onOpenChange={(open) => {
          if (!open) router.push("/purchasing/payments");
        }}
        id={id}
      />
    </FormPageProvider>
  );
}
