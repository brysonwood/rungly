"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Copy,
  Flame,
  GitBranch,
  Globe2,
  Linkedin,
  MapPin,
  Shield,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Zap,
} from "lucide-react";
import type { ProfileData, Badge as ProfileBadge } from "@/lib/data/profile";
import { getRankedUsers, tierForRating, nextTier, users, type UserSummary } from "@/lib/data/users";
import { useAccountStore, accountToUser, normalizeGradient } from "@/lib/store/account";
import { getProblemBySlug, problems } from "@/lib/data/problems";
import { useProgressStore } from "@/lib/store/progress";
import { Avatar } from "@/components/site/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress, Ring } from "@/components/ui/progress";
import { Heatmap } from "@/components/charts/Heatmap";
import { RatingChart } from "@/components/charts/RatingChart";
import { useToast } from "@/components/ui/toast";
import { cn, formatDate, formatNumber, relativeTime } from "@/lib/utils";

const badgeIcons = {
  zap: Zap,
  award: Award,
  flame: Flame,
  shield: Shield,
  trophy: Trophy,
  target: Target,
};

const badgeTones = {
  emerald: "border-accent/25 bg-accent/[0.06] text-accent-bright",
  cyan: "border-cyan/25 bg-cyan/[0.06] text-cyan",
  amber: "border-amber/25 bg-amber/[0.06] text-amber",
  violet: "border-violet/25 bg-violet/[0.06] text-violet",
  rose: "border-rose/25 bg-rose/[0.06] text-rose",
};

function BadgeCard({ badge }: { badge: ProfileBadge }) {
  const Icon = badgeIcons[badge.icon];
  return (
    <div className={cn("flex flex-col items-center rounded-xl border p-3 text-center", badgeTones[badge.tone])}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-current/20 bg-white/[0.03]">
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 text-[10px] font-medium text-ink">{badge.name}</p>
      <p className="mt-0.5 text-[8px] leading-relaxed text-faint">{badge.description}</p>
    </div>
  );
}

export function ProfileView({ profile }: { profile: ProfileData }) {
  const { toast } = useToast();
  const [following, setFollowing] = useState(false);
  const accounts = useAccountStore((state) => state.accounts);
  const currentUsername = useAccountStore((state) => state.currentUsername);
  const account = currentUsername ? accounts[currentUsername] : undefined;
  const isMe = profile.user.username === currentUsername;
  const user: UserSummary =
    isMe && account
      ? {
          ...profile.user,
          name: account.name,
          headline: account.headline,
          company: account.company,
          country: account.country || profile.user.country,
          gradient: normalizeGradient(account.gradient || profile.user.gradient),
          bio: account.bio,
          location: account.location,
          website: account.website,
          github: account.github,
          linkedin: account.linkedin,
        }
      : profile.user;
  const tier = tierForRating(user.rating);
  const upcoming = nextTier(user.rating);
  const submissions = useProgressStore((state) => state.submissions);
  const solved = useProgressStore((state) => state.solved);
  const localSubmissions = isMe ? submissions : [];
  const recent = localSubmissions.length
    ? localSubmissions.slice(0, 6).map((submission) => ({
        problemSlug: submission.problemSlug,
        problemTitle: submission.problemTitle,
        status: submission.verdict,
        language: submission.language,
        timeAgo: relativeTime(submission.createdAt),
        scanUs: submission.scanUs,
      }))
    : profile.recentSubmissions;
  const localSolvedCount = Object.keys(solved).length;
  const totalSolved = isMe && localSubmissions.length ? localSolvedCount : profile.difficultySolved.easy + profile.difficultySolved.medium + profile.difficultySolved.hard + profile.difficultySolved.expert;
  const difficultySolved = useMemo(() => {
    if (!isMe) return profile.difficultySolved;
    return problems.reduce(
      (counts, problem) => {
        if (!solved[problem.slug]) return counts;
        const key = problem.difficulty.toLowerCase() as keyof typeof counts;
        if (key in counts) counts[key] += 1;
        return counts;
      },
      { easy: 0, medium: 0, hard: 0, expert: 0 },
    );
  }, [isMe, profile.difficultySolved, solved]);
  const leaderboard = useMemo(() => {
    const dynamic = Object.values(accounts)
      .filter((item) => !users.some((seed) => seed.username === item.username))
      .map(accountToUser);
    return [...getRankedUsers(), ...dynamic].sort((a, b) => b.rating - a.rating);
  }, [accounts]);
  const globalRank = Math.max(1, leaderboard.findIndex((item) => item.username === user.username) + 1);
  const topPercent = Math.max(0.1, (globalRank / Math.max(1, leaderboard.length)) * 100);
  const portfolioSlugs = isMe
    ? Object.keys(solved).slice(0, 4)
    : ["seal-in-motor-starter", "conveyor-jam-recovery", "debounce-noisy-sensor"];
  const portfolio = portfolioSlugs
    .map((slug) => getProblemBySlug(slug))
    .filter((problem): problem is NonNullable<typeof problem> => Boolean(problem));
  const tierProgress = upcoming
    ? ((user.rating - tier.min) / Math.max(1, upcoming.min - tier.min)) * 100
    : 100;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Profile link copied", description: "Share it with a hiring manager.", tone: "success" });
    } catch {
      toast({ title: "Clipboard unavailable", tone: "error" });
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="rounded-xl border border-line bg-panel">
        <div className="p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar name={user.name} gradient={user.gradient} size="xl" className="ring-4 ring-bg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">{user.name}</h1>
                <span className={cn("rounded-full border px-2 py-0.5 font-mono text-[8px]", tier.chip)}>
                  {tier.name}
                </span>
                {isMe ? <Badge tone="neutral">your profile</Badge> : null}
              </div>
              <p className="mt-1 font-mono text-[10px] text-faint">@{user.username}</p>
              <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">{user.headline}</p>
              {user.bio && user.bio !== user.headline ? (
                <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">{user.bio}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] text-faint">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {user.location || user.country} {user.company ? `· ${user.company}` : ""}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Globe2 className="h-3 w-3" /> rungly.io/profile/{user.username}
                </span>
                <span>joined {formatDate(user.joined)}</span>
                {user.website ? (
                  <a href={user.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                    <Globe2 className="h-3 w-3" /> website
                  </a>
                ) : null}
                {user.github ? (
                  <a href={`https://github.com/${user.github}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                    <GitBranch className="h-3 w-3" /> github
                  </a>
                ) : null}
                {user.linkedin ? (
                  <a href={`https://linkedin.com/in/${user.linkedin}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                    <Linkedin className="h-3 w-3" /> linkedin
                  </a>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={share}>
                <Copy className="h-3.5 w-3.5" /> Share
              </Button>
              {!isMe ? (
                <Button
                  variant={following ? "secondary" : "primary"}
                  size="sm"
                  onClick={() => {
                    setFollowing((value) => !value);
                    toast({
                      title: following ? "Unfollowed" : `Following ${user.name}`,
                      tone: "info",
                    });
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" /> {following ? "Following" : "Follow"}
                </Button>
              ) : (
                <>
                  <Link href="/account" className={cn("inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-[11px] text-muted hover:border-lineStrong hover:text-ink")}>
                    Edit profile
                  </Link>
                  <Link href="/problems" className={buttonStyles("primary", "sm")}>
                    <Zap className="h-3 w-3" /> Keep solving
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Rating", value: user.rating, hint: upcoming ? `${upcoming.min - user.rating} to ${upcoming.name}` : "top tier", icon: Trophy },
              { label: "Global rank", value: `#${globalRank}`, hint: `top ${topPercent.toFixed(1)}%`, icon: Target },
              { label: "Solved", value: totalSolved, hint: `${difficultySolved.hard + difficultySolved.expert} hard+`, icon: CheckCircle2 },
              { label: "Contests", value: profile.contests, hint: "rated events", icon: Award },
              { label: "Streak", value: `${user.streak}d`, hint: "daily scan", icon: Flame },
              { label: "Followers", value: profile.followers, hint: `${profile.following} following`, icon: UserPlus },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-lg border border-line bg-surface/40 p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[8px] uppercase tracking-wider text-faint">{stat.label}</p>
                    <Icon className="h-3.5 w-3.5 text-accent/70" />
                  </div>
                  <p className="mt-1 text-xl font-semibold text-ink">{stat.value}</p>
                  <p className="mt-0.5 font-mono text-[8px] text-faint">{stat.hint}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <Card className="min-w-0 overflow-hidden">
            <Heatmap activity={profile.activity} />
          </Card>

          <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
            <Card className="min-w-0">
              <RatingChart points={profile.ratingHistory} />
            </Card>
            <Card className="min-w-0">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">Solved</p>
                  <p className="mt-0.5 font-mono text-[9px] text-faint">{totalSolved} accepted</p>
                </div>
                <Link href="/problems" className="text-[9px] text-accent-bright hover:underline">
                  problem set
                </Link>
              </div>
              <div className="mt-4 flex justify-center">
                <Ring value={(totalSolved / problems.length) * 100} size={110} stroke={9}>
                  <div className="text-center">
                    <p className="font-mono text-xl text-ink">{totalSolved}</p>
                    <p className="font-mono text-[7px] text-faint">of {problems.length}</p>
                  </div>
                </Ring>
              </div>
              <div className="mt-3 space-y-1.5">
                {[
                  { label: "Easy", value: difficultySolved.easy, color: "bg-accent", total: 2 },
                  { label: "Medium", value: difficultySolved.medium, color: "bg-amber", total: 3 },
                  { label: "Hard", value: difficultySolved.hard, color: "bg-rose", total: 2 },
                  { label: "Expert", value: difficultySolved.expert, color: "bg-violet", total: 1 },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span className="w-10 text-[9px] text-faint">{item.label}</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className={cn("h-full rounded-full", item.color)}
                        style={{ width: `${(item.value / Math.max(1, item.total)) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono text-[8px] text-faint">{item.value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Pattern mastery</p>
                <Target className="h-4 w-4 text-cyan/70" />
              </div>
              <div className="mt-3 space-y-2.5">
                {profile.categoryMastery.map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted">{item.label}</span>
                      <span className="font-mono text-[8px] text-faint">{item.value}%</span>
                    </div>
                    <Progress value={item.value} className="mt-1" tone={item.value > 70 ? "emerald" : item.value > 45 ? "cyan" : "amber"} />
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Badges</p>
                <Sparkles className="h-4 w-4 text-amber/70" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {profile.badges.map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} />
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Recent submissions</p>
                <p className="mt-0.5 font-mono text-[9px] text-faint">
                  {recent.length} attempts{isMe ? " · live from this browser" : ""}
                </p>
              </div>
              <Link href="/problems" className="text-[9px] text-accent-bright hover:underline">
                practice more
              </Link>
            </div>
            <div className="mt-3 space-y-1.5">
              {recent.map((submission, index) => (
                <Link
                  key={`${submission.problemSlug}-${index}`}
                  href={`/problems/${submission.problemSlug}`}
                  className="group flex items-center gap-2.5 rounded-lg border border-line bg-surface/40 px-2.5 py-2 transition hover:border-lineStrong"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      submission.status === "Accepted" ? "bg-accent-bright" : "bg-rose",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10.5px] text-ink group-hover:text-accent-bright">
                      {submission.problemTitle}
                    </p>
                    <p className="mt-0.5 font-mono text-[8px] text-faint">
                      {submission.language} · {submission.scanUs.toFixed(1)} µs
                    </p>
                  </div>
                  <span
                    className={cn(
                      "hidden rounded-full border px-1.5 py-0.5 font-mono text-[7px] sm:inline",
                      submission.status === "Accepted"
                        ? "border-accent/20 bg-accent/[0.06] text-accent-bright"
                        : "border-rose/20 bg-rose/[0.05] text-rose",
                    )}
                  >
                    {submission.status}
                  </span>
                  <span className="font-mono text-[8px] text-faint">{submission.timeAgo}</span>
                  <ArrowUpRight className="h-3 w-3 text-faint" />
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <aside className="min-w-0 space-y-3">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Tier progress</p>
                <p className="mt-1 text-sm font-semibold text-ink">{tier.name}</p>
              </div>
              <span className="font-mono text-lg text-accent-bright">{user.rating}</span>
            </div>
            <Progress value={tierProgress} className="mt-2" />
            <p className="mt-1.5 font-mono text-[8px] text-faint">
              {upcoming ? `${upcoming.min - user.rating} rating to ${upcoming.name}` : "Top tier reached"}
            </p>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">{tier.description}</p>
            <Link href="/leaderboard" className="mt-2 inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline">
              View leaderboard <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Public solutions</p>
              <GitBranch className="h-4 w-4 text-faint" />
            </div>
            <div className="mt-2 space-y-1.5">
              {portfolio.map((problem) => (
                <Link
                  key={problem.slug}
                  href={`/problems/${problem.slug}`}
                  className="group rounded-lg border border-line bg-surface/40 px-2.5 py-2 transition hover:border-accent/25"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-accent-bright" />
                    <p className="min-w-0 flex-1 truncate text-[10px] text-ink group-hover:text-accent-bright">
                      {problem.title}
                    </p>
                    <ArrowUpRight className="h-3 w-3 text-faint" />
                  </div>
                  <p className="mt-0.5 pl-5 font-mono text-[8px] text-faint">
                    {problem.tags.filter((tag) => tag.scope === "OUTPUT").length} outputs ·{" "}
                    {problem.scanBenchmarkUs.toFixed(1)} µs
                  </p>
                </Link>
              ))}
              {portfolio.length === 0 ? (
                <p className="py-4 text-center text-[10px] text-faint">No public solutions yet.</p>
              ) : null}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Portfolio</p>
              <Globe2 className="h-4 w-4 text-cyan/70" />
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Your profile is public and verifiable. Every accepted solution includes the logic,
              waveform, scan time, and tag footprint.
            </p>
            <div className="mt-3 rounded-lg border border-line bg-surface p-2">
              <p className="truncate font-mono text-[9px] text-accent-bright">rungly.io/profile/{user.username}</p>
            </div>
            <Button variant="secondary" size="sm" className="mt-2 w-full" onClick={share}>
              <Copy className="h-3 w-3" /> Copy link
            </Button>
          </Card>

          <Card>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Community</p>
            <div className="mt-2 flex items-center justify-between text-[10px]">
              <span className="text-muted">{profile.followers} followers</span>
              <span className="text-muted">{profile.following} following</span>
            </div>
            <div className="mt-2 flex gap-1.5">
              <a
                href="https://github.com/brysonwood"
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-line py-1.5 text-[9px] text-faint hover:text-ink"
              >
                <GitBranch className="h-3 w-3" /> GitHub
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-line py-1.5 text-[9px] text-faint hover:text-ink"
              >
                <Linkedin className="h-3 w-3" /> LinkedIn
              </a>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
