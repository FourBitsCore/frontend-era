import type { Metadata } from "next";
import InvoicesClient from "./invoices-client";

export const metadata: Metadata = {
  title: "Purchase Invoice · Deral ERP",
};

export default function PurchaseInvoicesPage() {
  return <InvoicesClient />;
}
