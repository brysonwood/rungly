import type { Metadata } from "next";
import { ChallengesIndex } from "@/components/challenges/ChallengesIndex";

export const metadata: Metadata = {
  title: "Challenges & Contests",
  description:
    "Daily PLC challenges, rated weekly contests, streaks, and Glicko-2 ratings for controls engineers.",
};

export default function ChallengesPage() {
  return <ChallengesIndex />;
}
