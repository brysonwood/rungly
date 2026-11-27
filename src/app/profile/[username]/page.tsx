import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfile } from "@/lib/data/profile";
import { getUserByUsername, users } from "@/lib/data/users";
import { ProfileView } from "@/components/profile/ProfileView";

export function generateStaticParams() {
  return users.map((user) => ({ username: user.username }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const user = getUserByUsername(username);
  if (!user) return { title: "Profile not found" };
  return {
    title: `${user.name} (@${user.username})`,
    description: `${user.name} — ${user.headline} Rungly rating ${user.rating}.`,
  };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = getProfile(username);
  if (!profile) notFound();
  return <ProfileView key={profile.user.username} profile={profile} />;
}
