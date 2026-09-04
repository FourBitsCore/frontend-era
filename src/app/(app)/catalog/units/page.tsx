import type { Metadata } from "next";
import UnitsClient from "./units-client";

export const metadata: Metadata = {
  title: "Unit · Deral ERP",
};

export default function UnitsPage() {
  return <UnitsClient />;
}