"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ArrowLeft } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const FormPageContext = createContext(false);

export function FormPageProvider({ children }: { children: ReactNode }) {
  return <FormPageContext.Provider value={true}>{children}</FormPageContext.Provider>;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const pageMode = useContext(FormPageContext);

  if (pageMode) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            {description ? (
              <p className="text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit rounded-lg"
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft className="mr-1 size-3.5" weight="light" />
            Kembali
          </Button>
        </div>
        <div
          className={`rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6 ${
            className ?? ""
          }`}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[85vh] overflow-y-auto ${className ?? "max-w-4xl"}`}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
