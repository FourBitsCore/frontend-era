"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import InvoiceFormDialog from "../invoice-form";

export default function NewPurchaseInvoicePage() {
  const router = useRouter();
  const back = () => router.push("/purchasing/invoices");

  return (
    <FormPageProvider>
      <InvoiceFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
