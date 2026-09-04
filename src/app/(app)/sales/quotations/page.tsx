import type { Metadata } from "next";
import QuotationsClient from "./quotations-client";

export const metadata: Metadata = {
  title: "Quotation · Deral ERP",
};

export default function QuotationsPage() {
  return <QuotationsClient />;
}
