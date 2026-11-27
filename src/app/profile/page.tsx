import type { Metadata } from "next";
import { ProfilePageClient } from "@/components/profile/ProfilePageClient";

export const metadata: Metadata = {
  title: "Your profile",
  description: "Your Rungly portfolio: rating, solved problems, activity, badges, and verified solutions.",
};

export default function ProfilePage() {
  return <ProfilePageClient />;
}
