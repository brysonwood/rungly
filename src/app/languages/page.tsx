import type { Metadata } from "next";
import { LanguageLab } from "@/components/languages/LanguageLab";

export const metadata: Metadata = {
  title: "PLC languages",
  description: "Program and test Function Block Diagram, Sequential Function Chart, and Instruction List on the same PLC scan engine.",
};

export default function LanguagesPage() {
  return <LanguageLab />;
}
