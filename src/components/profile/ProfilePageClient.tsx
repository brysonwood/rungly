"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAccountStore, accountToUser } from "@/lib/store/account";
import { buildProfile } from "@/lib/data/profile";
import { getUserByUsername } from "@/lib/data/users";
import { ProfileView } from "@/components/profile/ProfileView";
import { buttonStyles } from "@/components/ui/button";

export function ProfilePageClient() {
  const currentUsername = useAccountStore((state) => state.currentUsername);
  const accounts = useAccountStore((state) => state.accounts);
  const account = currentUsername ? accounts[currentUsername] : undefined;

  const profile = useMemo(() => {
    if (account) return buildProfile(accountToUser(account));
    if (!currentUsername) return undefined;
    const user = getUserByUsername(currentUsername);
    return user ? buildProfile(user) : undefined;
  }, [account, currentUsername]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl text-ink">Sign in to see your profile.</h1>
        <p className="mt-2 text-sm text-muted">
          Your rating, submissions, activity, and portfolio live in your account.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/login" className={buttonStyles("primary", "md")}>
            Sign in
          </Link>
          <Link href="/signup" className={buttonStyles("outline", "md")}>
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return <ProfileView key={profile.user.username} profile={profile} />;
}
