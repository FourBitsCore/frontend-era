import type { Metadata } from "next";
import CashAccountsClient from "./cash-client";

export const metadata: Metadata = {
  title: "Kas & Bank · Deral ERP",
};

export default function CashAccountsPage() {
  return <CashAccountsClient />;
}