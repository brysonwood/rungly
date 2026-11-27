import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfile } from "@/lib/data/profile";
import { currentUsername } from "@/lib/data/users";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "Your Profile",
  description: "Your Rungly portfolio: rating, solved problems, activity, badges, and verified solutions.",
};

export default function ProfilePage() {
  const profile = getProfile(currentUsername);
  if (!profile) notFound();
  return <ProfileView profile={profile} />;
}
