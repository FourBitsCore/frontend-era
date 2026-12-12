"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import AccountFormDialog from "../../account-form";

type Account = {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  parentId: string | null;
  isHeader: boolean;
};

export default function EditAccountPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const back = () => router.push("/accounting/chart-of-accounts");

  const { data, isPending, error } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts", "all"]),
    queryFn: () => api.get<Account[]>("/chart-of-accounts"),
  });

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Akun tidak ditemukan" description="Data gagal dimuat." />;
  }

  const target = data.find((a) => a.id === id) ?? null;
  if (!target) {
    return <EmptyState title="Akun tidak ditemukan" description="Data gagal dimuat." />;
  }

  const parentAccounts = data
    .filter((a) => a.isHeader && a.id !== id)
    .map((a) => ({ id: a.id, accountCode: a.accountCode, accountName: a.accountName }));

  return (
    <FormPageProvider>
      <AccountFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={target}
        parentAccounts={parentAccounts}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
