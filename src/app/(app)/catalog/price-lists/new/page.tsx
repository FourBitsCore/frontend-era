"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import PriceListFormDialog from "../price-list-form";

export default function NewPriceListPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/price-lists");

  return (
    <FormPageProvider>
      <PriceListFormDialog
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
