"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import UserFormDialog from "../user-form";

export default function NewUserPage() {
  const router = useRouter();
  const back = () => router.push("/governance/users");

  return (
    <FormPageProvider>
      <UserFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
