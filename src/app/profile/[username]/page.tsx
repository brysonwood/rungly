import type { Metadata } from "next";
import { getProfile } from "@/lib/data/profile";
import { getUserByUsername, users } from "@/lib/data/users";
import { ProfileByUsername } from "@/components/profile/ProfileByUsername";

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
  if (!user) return { title: "Profile" };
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
  return <ProfileByUsername username={username} initialProfile={getProfile(username)} />;
}
