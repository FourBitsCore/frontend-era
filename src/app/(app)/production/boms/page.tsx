import type { Metadata } from "next";
import BomsClient from "./boms-client";

export const metadata: Metadata = {
  title: "Bill of Materials · Deral ERP",
};

export default function BomsPage() {
  return <BomsClient />;
}