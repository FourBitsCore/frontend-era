import type { Metadata } from "next";
import BranchesClient from "./branches-client";

export const metadata: Metadata = {
  title: "Cabang · Deral ERP",
};

export default function BranchesPage() {
  return <BranchesClient />;
}