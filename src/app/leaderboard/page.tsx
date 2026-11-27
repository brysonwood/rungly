import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard/Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "Global rankings for controls engineers. Glicko-2 ratings, tiers, streaks, and weekly movement.",
};

export default function LeaderboardPage() {
  return <Leaderboard />;
}
