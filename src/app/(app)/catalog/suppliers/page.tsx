import type { Metadata } from "next";
import SuppliersClient from "./suppliers-client";

export const metadata: Metadata = {
  title: "Pemasok · Deral ERP",
};

export default function SuppliersPage() {
  return <SuppliersClient />;
}
