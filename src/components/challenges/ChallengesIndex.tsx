"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  Lock,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { activeWeekly, challenges, dailyChallenge } from "@/lib/data/challenges";
import { problems } from "@/lib/data/problems";
import { useProgressStore } from "@/lib/store/progress";
import { TIERS } from "@/lib/data/users";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Countdown } from "@/components/challenges/Countdown";
import { cn, formatNumber } from "@/lib/utils";

function problemFor(slug: string) {
  return problems.find((problem) => problem.slug === slug);
}

export function ChallengesIndex() {
  const streak = useProgressStore((state) => state.streak);
  const solved = useProgressStore((state) => state.solved);
  const dailySolved = Boolean(solved[dailyChallenge.problemSlugs[0]]);
  const past = challenges.filter((challenge) => !challenge.featured);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Compete
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Pressure makes patterns stick.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Daily scans, rated weekly contests, and a Glicko-2 rating that reflects real controls
            problem-solving. No trivia. Just logic under time pressure.
          </p>
          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
            {challenges.length} events · {problems.length} problems · {challenges.filter((challenge) => challenge.kind === "weekly").length} weekly contests · {challenges.filter((challenge) => challenge.kind === "daily").length} daily scan
          </p>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-line bg-panel/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber" />
            <div>
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Daily streak</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{streak} days</p>
            </div>
          </div>
          <span className="h-8 w-px bg-line" />
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Your rating</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">1462</p>
          </div>
        </div>
      </div>

      <div className="mt-7 grid gap-3 lg:grid-cols-[1.2fr_.8fr]">
        <div className="relative overflow-hidden rounded-2xl border border-amber/25 bg-gradient-to-br from-amber/[0.1] via-panel to-panel p-6">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="amber">
                  <Flame className="h-3 w-3" /> Daily Scan
                </Badge>
                {dailySolved ? (
                  <Badge tone="emerald" dot>
                    accepted today
                  </Badge>
                ) : null}
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
                {dailyChallenge.title}
              </h2>
              <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">
                {dailyChallenge.summary}
              </p>
            </div>
            <Flame className="h-10 w-10 text-amber/60" />
          </div>
          <div className="relative mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              {dailyChallenge.problemSlugs.map((slug) => {
                const problem = problemFor(slug);
                return problem ? (
                  <Link
                    key={slug}
                    href={`/problems/${slug}`}
                    className="group flex items-center gap-2 rounded-lg border border-line bg-surface/60 px-3 py-2 transition hover:border-amber/30"
                  >
                    <Target className="h-3.5 w-3.5 text-amber/70" />
                    <span className="text-[11px] text-ink group-hover:text-amber">{problem.title}</span>
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </Link>
                ) : null;
              })}
            </div>
            <div className="rounded-xl border border-amber/20 bg-panel/70 px-4 py-3 text-center">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">resets in</p>
              <p className="mt-1 text-2xl font-semibold text-amber">
                <Countdown />
              </p>
              <p className="mt-0.5 font-mono text-[8px] text-faint">{formatNumber(dailyChallenge.participants)} solvers today</p>
            </div>
          </div>
          <div className="relative mt-4 flex items-center justify-between border-t border-amber/15 pt-3">
            <span className="font-mono text-[9px] text-faint">one problem · 24 hours · streak freeze at 7 days</span>
            <Link
              href={`/challenges/${dailyChallenge.slug}`}
              className="inline-flex items-center gap-1 text-[10px] text-amber hover:underline"
            >
              Open daily scan <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <Card className="relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-wider text-faint">Your streak</p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {streak} <span className="text-sm font-normal text-faint">days</span>
              </p>
            </div>
            <Flame className={cn("h-8 w-8", streak > 0 ? "text-amber" : "text-faint")} />
          </div>
          <div className="mt-4 flex items-center gap-1.5">
            {Array.from({ length: 7 }).map((_, index) => {
              const active = index >= 7 - Math.min(streak, 7);
              return (
                <div
                  key={index}
                  className={cn(
                    "flex h-8 flex-1 items-center justify-center rounded-md border font-mono text-[8px]",
                    active
                      ? "border-amber/30 bg-amber/10 text-amber"
                      : "border-line bg-surface/40 text-faint/50",
                  )}
                >
                  {active ? <Flame className="h-3 w-3" /> : "·"}
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-surface/40 px-2.5 py-2">
            <span className="text-[10px] text-muted">Streak freeze</span>
            <Badge tone="cyan">1 available</Badge>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-faint">
            A wrong answer does not break the streak. Only a full day without an accepted Daily Scan
            does.
          </p>
        </Card>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_330px]">
        <Link
          href={`/challenges/${activeWeekly.slug}`}
          className="group relative overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[0.08] via-panel to-panel p-6 transition hover:border-accent/40"
        >
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/5" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="emerald">
                  <Swords className="h-3 w-3" /> Rated weekly
                </Badge>
                <span className="font-mono text-[9px] text-faint">90 minutes · 4 problems</span>
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink">{activeWeekly.title}</h2>
              <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted">{activeWeekly.summary}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {activeWeekly.problemSlugs.map((slug) => {
                  const problem = problemFor(slug);
                  return problem ? (
                    <span
                      key={slug}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/60 px-2 py-1 font-mono text-[8.5px] text-muted"
                    >
                      {problem.title}
                      <span className="text-faint">{problem.points}pt</span>
                    </span>
                  ) : null;
                })}
              </div>
            </div>
            <div className="rounded-xl border border-accent/20 bg-panel/70 px-4 py-3 text-center">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">starts in</p>
              <p className="mt-1 text-2xl font-semibold text-accent-bright">
                <Countdown kind="weekly" />
              </p>
              <p className="mt-0.5 font-mono text-[8px] text-faint">{formatNumber(activeWeekly.participants)} registered</p>
            </div>
          </div>
          <div className="relative mt-4 flex items-center justify-between border-t border-accent/15 pt-3">
            <span className="font-mono text-[9px] text-faint">{activeWeekly.reward}</span>
            <span className="inline-flex items-center gap-1 text-[10px] text-accent-bright">
              View contest <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>

        <Card className="relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[9px] uppercase tracking-wider text-faint">Rating tiers</p>
            <Trophy className="h-4 w-4 text-amber/70" />
          </div>
          <div className="mt-3 space-y-1.5">
            {TIERS.slice().reverse().map((tier) => (
              <div key={tier.name} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: tier.color }} />
                <span className="flex-1 text-[10px] text-muted">{tier.name}</span>
                <span className="font-mono text-[8px] text-faint">
                  {tier.min}+
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-line bg-surface/40 p-2.5">
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-faint">You are here</span>
              <Badge tone="emerald">Technician · 1462</Badge>
            </div>
            <Progress value={87} className="mt-2" />
            <p className="mt-1 font-mono text-[8px] text-faint">38 rating to Controls Engineer</p>
          </div>
        </Card>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Past & upcoming</h2>
          <Link href="/leaderboard" className="text-[10px] text-faint hover:text-ink">
            Global leaderboard <ArrowUpRight className="inline h-3 w-3" />
          </Link>
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {past.map((challenge) => (
            <Link
              key={challenge.slug}
              href={`/challenges/${challenge.slug}`}
              className="group rounded-xl border border-line bg-panel/60 p-4 transition hover:border-lineStrong"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={challenge.kind === "daily" ? "amber" : "neutral"}>
                      {challenge.kind === "daily" ? "Daily" : "Weekly"}
                    </Badge>
                    <span className="font-mono text-[8px] text-faint">{challenge.cadence}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-ink group-hover:text-accent-bright">
                    {challenge.title}
                  </h3>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{challenge.summary}</p>
                </div>
                {challenge.problemSlugs.length > 0 ? (
                  <span className="flex items-center gap-1 font-mono text-[8px] text-faint">
                    <CheckCircle2 className="h-3 w-3 text-accent/60" /> closed
                  </span>
                ) : (
                  <span className="flex items-center gap-1 font-mono text-[8px] text-faint">
                    <Lock className="h-3 w-3" /> soon
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3 border-t border-line/60 pt-2 font-mono text-[8px] text-faint">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-2.5 w-2.5" /> {formatNumber(challenge.participants)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-2.5 w-2.5" /> {challenge.duration}
                </span>
                <span className="ml-auto inline-flex items-center gap-1 text-accent-bright/70">
                  View results <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel/40 p-4">
        <Zap className="h-4 w-4 text-amber" />
        <p className="text-[11px] text-muted">
          Contests are rated with Glicko-2. Provisional ratings move faster for your first 10
          contests. Anti-cheat replays every submission server-side.
        </p>
        <Link href="/discuss" className="ml-auto text-[10px] text-accent-bright hover:underline">
          Contest rules
        </Link>
      </div>
    </div>
  );
}
