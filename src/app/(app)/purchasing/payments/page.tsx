import type { Metadata } from "next";
import PaymentsClient from "./payments-client";

export const metadata: Metadata = {
  title: "Supplier Payment · Deral ERP",
};

export default function SupplierPaymentsPage() {
  return <PaymentsClient />;
}
