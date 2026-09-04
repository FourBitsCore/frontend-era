import type { Metadata } from "next";
import FiscalPeriodsClient from "./fp-client";

export const metadata: Metadata = {
  title: "Periode Fiskal · Deral ERP",
};

export default function FiscalPeriodsPage() {
  return <FiscalPeriodsClient />;
}