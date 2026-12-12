"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import JournalFormDialog from "../../journal-form";

type JournalDetail = {
  id: string;
  journalDate: string;
  description: string;
  referenceType: string | null;
  status: string;
  lines: { accountId: string; debit: string | null; credit: string | null; description: string | null }[];
};

export default function EditJournalPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const back = () => router.push("/accounting/journals");

  const { data, isPending, error } = useQuery({
    queryKey: scopedKey(["/journal-entries", id]),
    queryFn: () => api.get<JournalDetail>(`/journal-entries/${id}`),
    enabled: Boolean(id),
  });

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Jurnal tidak ditemukan" description="Data gagal dimuat." />;
  }
  if (data.status !== "draft") {
    return <EmptyState title="Tidak dapat diedit" description="Hanya jurnal berstatus draft yang bisa diedit." />;
  }

  return (
    <FormPageProvider>
      <JournalFormDialog
        open
        target={data}
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
