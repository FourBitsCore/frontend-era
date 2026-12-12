"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import QuotationFormDialog from "../quotation-form";

export default function NewQuotationPage() {
  const router = useRouter();
  const back = () => router.push("/sales/quotations");

  return (
    <FormPageProvider>
      <QuotationFormDialog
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
