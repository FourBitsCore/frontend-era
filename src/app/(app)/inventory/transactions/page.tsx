import type { Metadata } from "next";
import TransactionsClient from "./transactions-client";

export const metadata: Metadata = {
  title: "Transaksi Stok · Deral ERP",
};

export default function TransactionsPage() {
  return <TransactionsClient />;
}