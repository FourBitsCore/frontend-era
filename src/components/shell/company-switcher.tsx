"use client";

import { Building, CaretDown, Check } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function CompanySwitcher() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const companies = useAuthStore((s) => s.companies);
  const activeCompanyId = useAuthStore((s) => s.activeCompanyId);
  const setActiveCompany = useAuthStore((s) => s.setActiveCompany);

  const active = companies.find((c) => c.id === activeCompanyId);

  function switchCompany(companyId: string) {
    if (companyId === activeCompanyId) return;
    setActiveCompany(companyId);
    queryClient.clear();
    queryClient.invalidateQueries();
    router.refresh();
    toast.success("Perusahaan aktif diganti");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-9 gap-2 rounded-full border-black/5 bg-white/60 pl-2.5 pr-2.5 text-sm font-medium shadow-none backdrop-blur transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-white/80 active:scale-[0.98] dark:border-white/10 dark:bg-white/5"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/10">
            <Building className="size-3.5" weight="light" />
          </span>
          <span className="max-w-40 truncate">{active ? active.name : "Pilih perusahaan"}</span>
          <CaretDown className="size-3.5 text-muted-foreground" weight="light" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Perusahaan aktif
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {companies.length === 0 ? (
          <div className="px-3 py-2 text-sm text-muted-foreground">
            Tidak ada perusahaan.
          </div>
        ) : (
          companies.map((company) => (
            <DropdownMenuItem
              key={company.id}
              onSelect={() => switchCompany(company.id)}
              className="gap-2.5 py-2.5"
            >
              <span className="flex h-6 w-11 items-center justify-center rounded-md bg-muted font-mono text-[10px] font-semibold">
                {company.code}
              </span>
              <span className="flex-1 truncate">{company.name}</span>
              {company.id === activeCompanyId ? (
                <Check className="size-4" weight="light" />
              ) : null}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}