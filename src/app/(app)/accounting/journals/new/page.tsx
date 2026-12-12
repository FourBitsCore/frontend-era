"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import JournalFormDialog from "../journal-form";

export default function NewJournalPage() {
  const router = useRouter();
  const back = () => router.push("/accounting/journals");

  return (
    <FormPageProvider>
      <JournalFormDialog
        open
        target={null}
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
