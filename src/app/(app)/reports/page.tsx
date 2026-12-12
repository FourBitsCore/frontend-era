import type { Metadata } from "next";
import ReportsClient from "./reports-client";

export const metadata: Metadata = {
  title: "Laporan · Deral ERP",
};

export default function ReportsPage() {
  return <ReportsClient />;
}
