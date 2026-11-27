import type { Metadata } from "next";
import { LearnIndex } from "@/components/lesson/LearnIndex";

export const metadata: Metadata = {
  title: "Learn Controls Engineering",
  description:
    "Practical lessons on relay logic, timers, scan cycles, analog control, and safety — each connected to a hands-on PLC problem.",
};

export default function LearnPage() {
  return <LearnIndex />;
}
