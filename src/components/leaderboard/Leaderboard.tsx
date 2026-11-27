"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Crown,
  Flame,
  Medal,
  Search,
  Shield,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { getRankedUsers, rankFor, TIERS, tierForRating, users, type UserSummary } from "@/lib/data/users";
import { useAccountStore, accountToUser } from "@/lib/store/account";
import { Avatar } from "@/components/site/Avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatNumber } from "@/lib/utils";

export function Leaderboard() {
  const [range, setRange] = useState<"all" | "week">("all");
  const [query, setQuery] = useState("");
  const accounts = useAccountStore((state) => state.accounts);
  const currentUsername = useAccountStore((state) => state.currentUsername);

  const allUsers = useMemo<UserSummary[]>(() => {
    const dynamic = Object.values(accounts)
      .filter((account) => !users.some((seed) => seed.username === account.username))
      .map(accountToUser);
    return [...users, ...dynamic];
  }, [accounts]);

  const ranked = useMemo(() => {
    const sorted = [...allUsers].sort((a, b) =>
      range === "week" ? b.weeklyDelta - a.weeklyDelta : b.rating - a.rating,
    );
    const q = query.trim().toLowerCase();
    return sorted.filter(
      (user) =>
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.username.toLowerCase().includes(q) ||
        user.company.toLowerCase().includes(q),
    );
  }, [allUsers, range, query]);

  const topThree = [...allUsers].sort((a, b) => b.rating - a.rating).slice(0, 3);
  const currentUser = allUsers.find((user) => user.username === currentUsername);
  const currentRank = currentUser ? [...allUsers].sort((a, b) => b.rating - a.rating).findIndex((user) => user.username === currentUser.username) + 1 : 0;
  const tier = currentUser ? tierForRating(currentUser.rating) : undefined;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Leaderboard
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            The best in the plant.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Ratings are earned through rated contests and problem performance. Scan efficiency and
            tag footprint break ties at the top of the board.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3">
          <Trophy className="h-5 w-5 text-amber" />
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Your rank</p>
            {currentUser ? (
              <p className="mt-0.5 text-sm font-semibold text-ink">
                #{currentRank}
                <span className="ml-1 font-mono text-[9px] text-faint">({currentUser.rating})</span>
              </p>
            ) : (
              <Link href="/login" className="mt-0.5 block text-sm font-semibold text-accent-bright hover:underline">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {topThree.map((user, index) => {
          const userTier = tierForRating(user.rating);
          const medal = index === 0 ? "text-amber" : index === 1 ? "text-slate-300" : "text-orange-400";
          return (
            <Link
              key={user.username}
              href={`/profile/${user.username}`}
              className={cn(
                "group relative overflow-hidden rounded-2xl border bg-panel/60 p-5 transition hover:-translate-y-0.5 hover:shadow-lift",
                index === 0
                  ? "border-amber/30 lg:order-2"
                  : index === 1
                    ? "border-lineStrong lg:order-1"
                    : "border-line lg:order-3",
              )}
            >
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-amber/5 blur-3xl" />
              <div className="flex items-start justify-between">
                <span className={cn("inline-flex items-center gap-1.5 font-mono text-[9px]", medal)}>
                  {index === 0 ? <Crown className="h-4 w-4" /> : <Medal className="h-4 w-4" />}
                  RANK {index + 1}
                </span>
                <span className="font-mono text-[8px] text-faint">{user.country}</span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Avatar name={user.name} gradient={user.gradient} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink group-hover:text-accent-bright">
                    {user.name}
                  </p>
                  <p className="truncate font-mono text-[8.5px] text-faint">@{user.username}</p>
                  <div
                    className={cn(
                      "mt-1 inline-flex rounded-full border px-1.5 py-0.5 font-mono text-[7.5px]",
                      userTier.chip,
                    )}
                  >
                    {userTier.name}
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "rating", value: user.rating },
                  { label: "solved", value: user.solved },
                  { label: "streak", value: `${user.streak}d` },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-line bg-surface/50 p-2">
                    <p className="font-mono text-[7px] text-faint">{stat.label}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-2.5">
                <span className="truncate text-[9px] text-faint">{user.company}</span>
                <span className="inline-flex items-center gap-0.5 font-mono text-[8px] text-accent-bright/80">
                  <TrendingUp className="h-2.5 w-2.5" /> {user.weeklyDelta >= 0 ? "+" : ""}
                  {user.weeklyDelta}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_300px]">
        <div className="overflow-hidden rounded-xl border border-line bg-panel/50">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <Segmented
              value={range}
              onChange={setRange}
              options={[
                { value: "all", label: "All time" },
                { value: "week", label: "This week" },
              ]}
            />
            <div className="relative ml-auto w-full max-w-[220px]">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search engineers…"
                className="h-8 w-full rounded-lg border border-line bg-surface pl-8 pr-2 text-[11px] text-ink outline-none placeholder:text-faint focus:border-accent/40"
              />
            </div>
            <span className="hidden items-center gap-1 font-mono text-[8px] text-faint sm:flex">
              <Users className="h-3 w-3" /> {ranked.length} of {users.length}
            </span>
          </div>
          <div className="hidden grid-cols-[42px_1fr_120px_70px_70px_60px_40px] gap-2 border-b border-line bg-surface/60 px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-faint sm:grid">
            <span>Rank</span>
            <span>Engineer</span>
            <span>Tier</span>
            <span className="text-right">Rating</span>
            <span className="text-right">Week</span>
            <span className="text-right">Solved</span>
            <span />
          </div>
          {ranked.map((user, index) => {
            const userTier = tierForRating(user.rating);
            const isMe = user.username === currentUsername;
            return (
              <Link
                key={user.username}
                href={`/profile/${user.username}`}
                className={cn(
                  "group grid grid-cols-[30px_1fr_auto] items-center gap-2 px-3 py-2.5 transition hover:bg-white/[0.025] sm:grid-cols-[42px_1fr_120px_70px_70px_60px_40px]",
                  index !== ranked.length - 1 && "border-b border-line/60",
                  isMe && "bg-accent/[0.04]",
                )}
              >
                <span className="font-mono text-[9px] text-faint">
                  {range === "all" ? rankFor(user.username) : index + 1}
                </span>
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar name={user.name} gradient={user.gradient} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[11px] font-medium text-ink group-hover:text-accent-bright">
                        {user.name}
                      </span>
                      {isMe ? <Badge tone="emerald">you</Badge> : null}
                    </div>
                    <p className="truncate font-mono text-[8px] text-faint">
                      {user.country} {user.company}
                    </p>
                  </div>
                </div>
                <div className="hidden sm:block">
                  <span
                    className={cn(
                      "inline-flex rounded-full border px-1.5 py-0.5 font-mono text-[7px]",
                      userTier.chip,
                    )}
                  >
                    {userTier.name}
                  </span>
                </div>
                <span className="text-right font-mono text-[10px] text-ink">{user.rating}</span>
                <span
                  className={cn(
                    "hidden text-right font-mono text-[9px] sm:block",
                    user.weeklyDelta >= 0 ? "text-accent-bright/80" : "text-rose/80",
                  )}
                >
                  {user.weeklyDelta >= 0 ? "+" : ""}
                  {user.weeklyDelta}
                </span>
                <span className="hidden text-right font-mono text-[9px] text-faint sm:block">
                  {user.solved}
                </span>
                <span className="hidden justify-end font-mono text-[9px] text-amber sm:flex">
                  <Flame className="h-3 w-3" /> {user.streak}
                </span>
              </Link>
            );
          })}
          {ranked.length === 0 ? (
            <div className="py-16 text-center text-xs text-faint">No engineers match “{query}”.</div>
          ) : null}
        </div>

        <aside className="space-y-3">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Your rating</p>
                <p className="mt-1 text-2xl font-semibold text-ink">{currentUser?.rating ?? "—"}</p>
              </div>
              <div className="text-right">
                <Badge tone="emerald">{tier?.name ?? "Sign in"}</Badge>
                <p className="mt-1 font-mono text-[8px] text-faint">{currentUser ? `#${currentRank} global` : "no account"}</p>
              </div>
            </div>
            <Progress value={currentUser ? Math.min(100, ((currentUser.rating - (tier?.min ?? 0)) / Math.max(1, (tier?.max ?? 1500) - (tier?.min ?? 0))) * 100) : 0} className="mt-3" />
            <p className="mt-1.5 font-mono text-[8px] text-faint">
              {currentUser ? `${Math.max(0, (tier?.max ?? currentUser.rating) - currentUser.rating)} rating to next tier` : "sign in to track your rating"}
            </p>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-surface/40 px-2 py-1.5">
              <span className="text-[9px] text-faint">Weekly change</span>
              <span className="font-mono text-[9px] text-accent-bright">{currentUser ? `${currentUser.weeklyDelta >= 0 ? "+" : ""}${currentUser.weeklyDelta}` : "—"}</span>
            </div>
            <Link
              href={currentUser ? "/challenges" : "/login"}
              className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-accent/25 bg-accent/10 px-2 py-1.5 text-[10px] text-accent-bright hover:bg-accent/15"
            >
              {currentUser ? "Enter a rated contest" : "Sign in to compete"} <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-cyan/80" />
              <p className="text-sm font-semibold text-ink">Tier distribution</p>
            </div>
            <div className="mt-3 space-y-2">
              {TIERS.slice()
                .reverse()
                .map((item) => {
                  const count = users.filter((user) => tierForRating(user.rating).name === item.name).length;
                  return (
                    <div key={item.name}>
                      <div className="flex items-center justify-between text-[9px]">
                        <span className="text-muted">{item.name}</span>
                        <span className="font-mono text-[8px] text-faint">{count}</span>
                      </div>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${(count / users.length) * 100}%`, background: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Medal className="h-4 w-4 text-amber/80" />
              <p className="text-sm font-semibold text-ink">How rating works</p>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Rungly uses Glicko-2 with a rating deviation. New accounts move fast; established
              ratings stabilize. Contest performance is weighted more than practice solves.
            </p>
            <div className="mt-2 space-y-1 font-mono text-[8px] text-faint">
              <p>1200 · Technician</p>
              <p>1500 · Controls Engineer</p>
              <p>1800 · Senior Integrator</p>
              <p>2100 · Principal Architect</p>
            </div>
          </Card>
        </aside>
      </div>

      <div className="mt-8 rounded-xl border border-line bg-panel/40 p-4 text-center">
        <p className="font-mono text-[9px] text-faint">
          {formatNumber(users.reduce((sum, user) => sum + user.solved, 0))} accepted solutions across the
          community · updated every 15 minutes
        </p>
      </div>
    </div>
  );
}
