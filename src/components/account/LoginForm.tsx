"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, LockKeyhole, UserRound } from "lucide-react";
import { useAccountStore } from "@/lib/store/account";
import { getUserByUsername, users } from "@/lib/data/users";
import { Avatar } from "@/components/site/Avatar";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const demoUsernames = ["brysonwood", "marcus.logix", "servo_sarah", "plc_newbie"];

export function LoginForm() {
  const router = useRouter();
  const signIn = useAccountStore((state) => state.signIn);
  const accounts = useAccountStore((state) => state.accounts);
  const [identity, setIdentity] = useState("");
  const [error, setError] = useState("");

  const continueAs = (username: string) => {
    signIn(username);
    router.push("/profile");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = identity.trim().toLowerCase();
    if (!normalized) {
      setError("Enter your username or email.");
      return;
    }
    const saved = Object.values(accounts).find(
      (account) =>
        account.username.toLowerCase() === normalized ||
        account.email.toLowerCase() === normalized ||
        account.name.toLowerCase() === normalized,
    );
    if (saved) {
      continueAs(saved.username);
      return;
    }
    const seed = users.find(
      (user) =>
        user.username.toLowerCase() === normalized ||
        `${user.username}@rungly.demo` === normalized ||
        user.name.toLowerCase() === normalized,
    );
    if (!seed) {
      setError("No local account matched. Create an account to get started.");
      return;
    }
    continueAs(seed.username);
  };

  return (
    <div className="mx-auto grid max-w-[1080px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_420px] lg:items-center lg:py-20">
      <div className="max-w-lg">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Accounts</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl">
          Pick up where you left off.
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Your profile carries your rating, solved problems, submission history, scenario scores, and
          leaderboard position. Sign in to a demo account or create your own local profile.
        </p>
        <div className="mt-7 space-y-2.5 border-t border-line pt-5 text-[12px] text-muted">
          {[
            "A public profile with your bio, title, and links",
            "Contest rating, global rank, and difficulty breakdown",
            "A complete submission and activity history",
          ].map((item) => (
            <p key={item} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              {item}
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-panel p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface">
            <LockKeyhole className="h-4 w-4 text-accent" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Sign in</h2>
            <p className="text-[10px] text-faint">Local demo accounts · no password required</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block">
            <span className="text-[11px] font-medium text-muted">Username or email</span>
            <div className="mt-1 flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:border-accent/60">
              <UserRound className="h-4 w-4 text-faint" />
              <input
                value={identity}
                onChange={(event) => {
                  setIdentity(event.target.value);
                  setError("");
                }}
                placeholder="brysonwood"
                className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint/70"
              />
            </div>
          </label>
          {error ? <p className="text-[11px] text-rose">{error}</p> : null}
          <button type="submit" className={cn(buttonStyles("primary", "md"), "w-full")}>
            Continue <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">demo accounts</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="space-y-1.5">
          {demoUsernames.map((username) => {
            const user = getUserByUsername(username);
            if (!user) return null;
            return (
              <button
                key={username}
                onClick={() => continueAs(username)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-line px-2.5 py-2 text-left transition hover:border-lineStrong hover:bg-surface"
              >
                <Avatar name={user.name} gradient={user.gradient} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-medium text-ink">{user.name}</span>
                  <span className="block truncate font-mono text-[9px] text-faint">@{user.username}</span>
                </span>
                <ArrowRight className="h-3 w-3 text-faint" />
              </button>
            );
          })}
        </div>

        <p className="mt-5 border-t border-line pt-4 text-center text-[11px] text-muted">
          New here?{" "}
          <Link href="/signup" className="font-medium text-accent-bright hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
