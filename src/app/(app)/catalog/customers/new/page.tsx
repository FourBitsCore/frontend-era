"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import CustomerFormDialog from "../customer-form";

export default function NewCustomerPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/customers");

  return (
    <FormPageProvider>
      <CustomerFormDialog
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
