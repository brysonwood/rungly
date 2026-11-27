import type { Metadata } from "next";
import { HmiStudio } from "@/components/automation/HmiStudio";

export const metadata: Metadata = {
  title: "HMI designer",
  description: "Design and preview an operator HMI screen bound to live PLC tags.",
};

export default function HmiPage() {
  return <HmiStudio />;
}
