"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import InvoiceDetail from "../invoice-detail";

export default function PurchaseInvoiceDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <InvoiceDetail
        open
        onOpenChange={(open) => {
          if (!open) router.push("/purchasing/invoices");
        }}
        id={id}
      />
    </FormPageProvider>
  );
}
