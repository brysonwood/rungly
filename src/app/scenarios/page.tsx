import type { Metadata } from "next";
import { ScenarioIndex } from "@/components/scenario/ScenarioIndex";

export const metadata: Metadata = {
  title: "Scenario Labs",
  description:
    "Open-ended PLC labs with live plants: jam recovery, tank level control, guided fault injection, and objective checklists.",
};

export default function ScenariosPage() {
  return <ScenarioIndex />;
}
