import type { Metadata } from "next";
import ChartOfAccountsClient from "./coa-client";

export const metadata: Metadata = {
  title: "Chart of Accounts · Deral ERP",
};

export default function CoaPage() {
  return <ChartOfAccountsClient />;
}