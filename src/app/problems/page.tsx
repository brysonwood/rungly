import type { Metadata } from "next";
import { ProblemExplorer } from "@/components/problems/ProblemExplorer";

export const metadata: Metadata = {
  title: "Problem Set",
  description:
    "Solve PLC problems across relay logic, timers, sequencing, analog control, and safety. Ladder logic and Structured Text, graded against scan-cycle testbenches.",
};

export default function ProblemsPage() {
  return <ProblemExplorer />;
}
