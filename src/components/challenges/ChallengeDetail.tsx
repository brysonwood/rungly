"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  Play,
  ShieldAlert,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import type { Challenge } from "@/lib/data/challenges";
import { problems } from "@/lib/data/problems";
import { getUserByUsername } from "@/lib/data/users";
import { useProgressStore } from "@/lib/store/progress";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Countdown } from "@/components/challenges/Countdown";
import { Markdown } from "@/components/Markdown";
import { Avatar } from "@/components/site/Avatar";
import { cn, formatNumber } from "@/lib/utils";

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function ChallengeDetail({ challenge }: { challenge: Challenge }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const solved = useProgressStore((state) => state.solved);
  const streak = useProgressStore((state) => state.streak);
  const ended = challenge.slug === "weekly-06" || challenge.slug === "commissioning-cup";
  const contestProblems = challenge.problemSlugs
    .map((slug) => problems.find((problem) => problem.slug === slug))
    .filter((problem): problem is NonNullable<typeof problem> => Boolean(problem));
  const solvedCount = contestProblems.filter((problem) => solved[problem.slug]).length;
  const dailyProblem = challenge.kind === "daily" ? contestProblems[0] : undefined;
  const isDailySolved = dailyProblem ? Boolean(solved[dailyProblem.slug]) : false;
  const remaining = startedAt ? 90 * 60 * 1000 - (now - startedAt) : 0;

  useEffect(() => {
    if (!startedAt) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
      <Link href="/challenges" className="inline-flex items-center gap-1 text-[10px] text-faint hover:text-ink">
        <ArrowLeft className="h-3 w-3" /> All challenges
      </Link>

      <div className="mt-4 relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-elevated/70 via-panel to-panel p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={challenge.kind === "daily" ? "amber" : "emerald"}>
                {challenge.kind === "daily" ? <Flame className="h-3 w-3" /> : <Swords className="h-3 w-3" />}
                {challenge.kind === "daily" ? "Daily Scan" : "Weekly Contest"}
              </Badge>
              <span className="font-mono text-[9px] text-faint">{challenge.cadence}</span>
              {ended ? <Badge tone="neutral">closed</Badge> : null}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{challenge.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{challenge.subtitle}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[9px] text-faint">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" /> {formatNumber(challenge.participants)} participants
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3" /> {challenge.duration}
              </span>
              <span className="inline-flex items-center gap-1 text-accent-bright/80">
                <Trophy className="h-3 w-3" /> {challenge.reward}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-line bg-panel/80 px-5 py-4 text-center backdrop-blur">
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">
              {challenge.kind === "daily" ? "resets in" : startedAt ? "contest time" : "starts in"}
            </p>
            <p className="mt-1 text-3xl font-semibold text-ink">
              {challenge.kind === "daily" ? (
                <Countdown />
              ) : startedAt ? (
                formatRemaining(remaining)
              ) : (
                <Countdown kind="weekly" />
              )}
            </p>
            {challenge.kind === "weekly" && !ended ? (
              <Button
                variant={startedAt ? "secondary" : "primary"}
                size="sm"
                className="mt-2"
                onClick={() => {
                  setStartedAt(Date.now());
                  setNow(Date.now());
                }}
              >
                <Play className="h-3 w-3" /> {startedAt ? "Restart timer" : "Start contest"}
              </Button>
            ) : challenge.kind === "daily" ? (
              <div className="mt-2 flex items-center justify-center gap-1 font-mono text-[8px] text-amber">
                <Flame className="h-2.5 w-2.5" /> {streak} day streak
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          <Card className="min-w-0 overflow-hidden">
            <Markdown>{challenge.description}</Markdown>
          </Card>

          {contestProblems.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-line bg-panel/60">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Problems</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {challenge.kind === "daily" ? "Today's scan" : "Contest set"}
                  </p>
                </div>
                <Badge tone="outline">
                  {solvedCount}/{contestProblems.length} solved
                </Badge>
              </div>
              {contestProblems.map((problem, index) => {
                const isSolved = Boolean(solved[problem.slug]);
                return (
                  <Link
                    key={problem.slug}
                    href={`/problems/${problem.slug}`}
                    className={cn(
                      "group flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.02]",
                      index !== contestProblems.length - 1 && "border-b border-line/60",
                    )}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-surface font-mono text-[8px] text-faint">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[12px] font-medium text-ink group-hover:text-accent-bright">
                          {problem.title}
                        </span>
                        {isSolved ? <CheckCircle2 className="h-3.5 w-3.5 text-accent-bright" /> : null}
                      </div>
                      <p className="mt-0.5 truncate text-[9.5px] text-faint">{problem.summary}</p>
                    </div>
                    <DifficultyBadge difficulty={problem.difficulty} />
                    <span className="hidden font-mono text-[9px] text-faint sm:block">{problem.points} pts</span>
                    <ArrowRight className="h-3.5 w-3.5 text-faint transition group-hover:translate-x-0.5 group-hover:text-accent-bright" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card>
              <div className="flex flex-col items-center py-8 text-center">
                <Target className="h-7 w-7 text-faint" />
                <p className="mt-3 text-sm font-medium text-ink">Problems are not released yet.</p>
                <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
                  Registration opens two weeks before the event. Check back, or warm up in the
                  scenario labs.
                </p>
                <Link href="/scenarios" className="mt-3 text-[10px] text-accent-bright hover:underline">
                  Browse scenario labs
                </Link>
              </div>
            </Card>
          )}

          <Card>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose/80" />
              <p className="text-sm font-semibold text-ink">Rules</p>
            </div>
            <ul className="mt-2 space-y-1.5">
              {challenge.rules.map((rule, index) => (
                <li key={index} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent/60" />
                  {rule}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <aside className="space-y-3">
          {challenge.kind === "daily" ? (
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Today&apos;s status</p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {isDailySolved ? "Streak secured" : "Not yet solved"}
                  </p>
                </div>
                {isDailySolved ? (
                  <CheckCircle2 className="h-6 w-6 text-accent-bright" />
                ) : (
                  <Flame className="h-6 w-6 text-amber/60" />
                )}
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                {Array.from({ length: 7 }).map((_, index) => {
                  const active = index >= 7 - Math.min(streak, 7);
                  return (
                    <div
                      key={index}
                      className={cn(
                        "flex h-7 flex-1 items-center justify-center rounded border font-mono text-[7px]",
                        active
                          ? "border-amber/25 bg-amber/10 text-amber"
                          : "border-line bg-surface/40 text-faint/50",
                      )}
                    >
                      {active ? "🔥" : "·"}
                    </div>
                  );
                })}
              </div>
              {dailyProblem ? (
                <Link href={`/problems/${dailyProblem.slug}`} className="mt-3 block">
                  <Button className="w-full" variant={isDailySolved ? "secondary" : "primary"}>
                    {isDailySolved ? "Review solution" : "Solve daily scan"}
                  </Button>
                </Link>
              ) : null}
            </Card>
          ) : null}

          {challenge.standings.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-line bg-panel/60">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Standings</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">Leaderboard</p>
                </div>
                <Trophy className="h-4 w-4 text-amber/70" />
              </div>
              <div className="divide-y divide-line/60">
                {challenge.standings.slice(0, 8).map((standing, index) => {
                  const user = getUserByUsername(standing.username);
                  return (
                    <Link
                      key={standing.username}
                      href={`/profile/${standing.username}`}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 transition hover:bg-white/[0.02]",
                        standing.username === "brysonwood" && "bg-accent/[0.04]",
                      )}
                    >
                      <span
                        className={cn(
                          "w-4 text-right font-mono text-[9px]",
                          index < 3 ? "text-amber" : "text-faint",
                        )}
                      >
                        {standing.rank}
                      </span>
                      <Avatar
                        name={user?.name ?? standing.name}
                        gradient={user?.gradient ?? "from-slate-400 to-slate-600"}
                        size="xs"
                      />
                      <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
                        {user?.name ?? standing.name}
                      </span>
                      <span className="font-mono text-[9px] text-ink">{standing.score}</span>
                      <span className="hidden font-mono text-[8px] text-faint sm:block">{standing.penalty}</span>
                      <span
                        className={cn(
                          "font-mono text-[8px]",
                          standing.delta >= 0 ? "text-accent-bright/80" : "text-rose/80",
                        )}
                      >
                        {standing.delta >= 0 ? "+" : ""}
                        {standing.delta}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="border-t border-line px-3 py-2 text-right">
                <Link href="/leaderboard" className="text-[9px] text-faint hover:text-ink">
                  full leaderboard <ArrowUpRight className="inline h-2.5 w-2.5" />
                </Link>
              </div>
            </div>
          ) : null}

          <Card>
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-cyan/80" />
              <p className="text-sm font-semibold text-ink">Scoring</p>
            </div>
            <div className="mt-2 space-y-1.5 font-mono text-[9px] text-faint">
              <div className="flex justify-between">
                <span>Easy</span>
                <span className="text-ink">10 pts</span>
              </div>
              <div className="flex justify-between">
                <span>Medium</span>
                <span className="text-ink">25 pts</span>
              </div>
              <div className="flex justify-between">
                <span>Hard</span>
                <span className="text-ink">45 pts</span>
              </div>
              <div className="flex justify-between">
                <span>Expert</span>
                <span className="text-ink">80 pts</span>
              </div>
            </div>
            <Progress value={solvedCount ? (solvedCount / Math.max(1, contestProblems.length)) * 100 : 0} className="mt-2" />
            <p className="mt-1.5 text-[9px] leading-relaxed text-faint">
              Ties break by penalty time — the total minutes from contest start to each accepted
              submission.
            </p>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-violet/80" />
              <p className="text-sm font-semibold text-ink">Format</p>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
              Contest submissions are replayed against hidden suites after the timer ends. Sharing a
              working program during a live contest is disqualifying.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
