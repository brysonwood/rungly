import type { Metadata } from "next";
import { DiscussionBoard } from "@/components/community/DiscussionBoard";

export const metadata: Metadata = {
  title: "Discuss",
  description:
    "The Rungly community board for controls engineers: Ladder vs Structured Text, commissioning stories, and real PLC patterns.",
};

export default function DiscussPage() {
  return <DiscussionBoard />;
}
