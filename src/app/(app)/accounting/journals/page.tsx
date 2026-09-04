import type { Metadata } from "next";
import JournalsClient from "./journals-client";

export const metadata: Metadata = {
  title: "Jurnal Umum · Deral ERP",
};

export default function JournalsPage() {
  return <JournalsClient />;
}