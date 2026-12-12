"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import OrderFormDialog from "../order-form";

export default function NewOrderPage() {
  const router = useRouter();
  const back = () => router.push("/sales/orders");

  return (
    <FormPageProvider>
      <OrderFormDialog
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
