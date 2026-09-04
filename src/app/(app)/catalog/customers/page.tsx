import type { Metadata } from "next";
import CustomersClient from "./customers-client";

export const metadata: Metadata = {
  title: "Pelanggan · Deral ERP",
};

export default function CustomersPage() {
  return <CustomersClient />;
}