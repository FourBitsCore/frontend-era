"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ProductTypeFormDialog from "../product-type-form";

export default function NewProductTypePage() {
  const router = useRouter();
  const back = () => router.push("/catalog/product-types");

  return (
    <FormPageProvider>
      <ProductTypeFormDialog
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
