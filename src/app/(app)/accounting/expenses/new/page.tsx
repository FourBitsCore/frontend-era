"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ExpenseFormDialog from "../expense-form";

export default function NewExpensePage() {
  const router = useRouter();
  const back = () => router.push("/accounting/expenses");

  return (
    <FormPageProvider>
      <ExpenseFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
