import type { Metadata } from "next";
import TaxesClient from "./taxes-client";

export const metadata: Metadata = {
  title: "Pajak · Deral ERP",
};

export default function TaxesPage() {
  return <TaxesClient />;
}
