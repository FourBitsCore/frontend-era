"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ProductFormDialog from "../product-form";

export default function NewProductPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/products");

  return (
    <FormPageProvider>
      <ProductFormDialog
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
