import type { Metadata } from "next";
import InvoicesClient from "./invoices-client";

export const metadata: Metadata = {
  title: "Invoice Penjualan · Deral ERP",
};

export default function InvoicesPage() {
  return <InvoicesClient />;
}