"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import InvoiceFormDialog from "../invoice-form";

export default function NewInvoicePage() {
  const router = useRouter();
  const back = () => router.push("/sales/invoices");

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
