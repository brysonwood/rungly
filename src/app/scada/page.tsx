import type { Metadata } from "next";
import { ScadaConsole } from "@/components/automation/ScadaConsole";

export const metadata: Metadata = {
  title: "SCADA console",
  description: "A live operations console with process mimic, alarms, trends, and tag diagnostics.",
};

export default function ScadaPage() {
  return <ScadaConsole />;
}
