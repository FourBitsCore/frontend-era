import type { Metadata } from "next";
import CompaniesClient from "./companies-client";

export const metadata: Metadata = {
  title: "Perusahaan · Deral ERP",
};

export default function CompaniesPage() {
  return <CompaniesClient />;
}