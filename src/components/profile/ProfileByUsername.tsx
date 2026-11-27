"use client";

import { useMemo } from "react";
import { notFound } from "next/navigation";
import type { ProfileData } from "@/lib/data/profile";
import { buildProfile } from "@/lib/data/profile";
import { useAccountStore, accountToUser } from "@/lib/store/account";
import { useMounted } from "@/lib/hooks/use-mounted";
import { ProfileView } from "@/components/profile/ProfileView";

export function ProfileByUsername({
  username,
  initialProfile,
}: {
  username: string;
  initialProfile?: ProfileData;
}) {
  const mounted = useMounted();
  const account = useAccountStore((state) => state.accounts[username.toLowerCase()]);

  const profile = useMemo(() => {
    if (account) return buildProfile(accountToUser(account));
    return initialProfile;
  }, [account, initialProfile]);

  if (!profile) {
    if (!mounted) {
      return (
        <div className="mx-auto max-w-[1240px] animate-pulse px-4 py-10 sm:px-6">
          <div className="h-48 rounded-2xl border border-line bg-surface" />
        </div>
      );
    }
    notFound();
  }

  return <ProfileView key={profile.user.username} profile={profile} />;
}
