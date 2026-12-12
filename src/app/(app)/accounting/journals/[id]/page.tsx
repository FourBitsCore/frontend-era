"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import JournalDetailDialog from "../journal-detail-dialog";

export default function JournalDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <JournalDetailDialog
        open
        journalId={id}
        onOpenChange={(open) => {
          if (!open) router.push("/accounting/journals");
        }}
      />
    </FormPageProvider>
  );
}
