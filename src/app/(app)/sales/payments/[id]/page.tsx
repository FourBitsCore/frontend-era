"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PaymentDetail from "../payment-detail";

export default function PaymentDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <PaymentDetail id={id} onClose={() => router.push("/sales/payments")} />
    </FormPageProvider>
  );
}
