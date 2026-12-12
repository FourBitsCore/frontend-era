"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import BrandFormDialog from "../brand-form";

export default function NewBrandPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/brands");

  return (
    <FormPageProvider>
      <BrandFormDialog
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
