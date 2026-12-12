"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import CompanyFormDialog from "../company-form";

export default function NewCompanyPage() {
  const router = useRouter();
  const back = () => router.push("/governance/companies");

  return (
    <FormPageProvider>
      <CompanyFormDialog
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
