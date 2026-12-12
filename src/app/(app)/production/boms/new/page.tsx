"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import BomFormDialog from "../bom-form";

export default function NewBomPage() {
  const router = useRouter();
  const back = () => router.push("/production/boms");

  return (
    <FormPageProvider>
      <BomFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
