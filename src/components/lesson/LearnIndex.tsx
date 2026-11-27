"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Layers,
  Sparkles,
  Target,
} from "lucide-react";
import { lessons, lessonTags, tracks, type Lesson } from "@/lib/data/lessons";
import { useProgressStore } from "@/lib/store/progress";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const accentClasses: Record<string, { text: string; border: string; bg: string; bar: "emerald" | "cyan" | "amber" | "violet" }> = {
  emerald: {
    text: "text-accent-bright",
    border: "border-accent/20",
    bg: "bg-accent/[0.05]",
    bar: "emerald",
  },
  cyan: { text: "text-cyan", border: "border-cyan/20", bg: "bg-cyan/[0.05]", bar: "cyan" },
  amber: { text: "text-amber", border: "border-amber/20", bg: "bg-amber/[0.05]", bar: "amber" },
  violet: { text: "text-violet", border: "border-violet/20", bg: "bg-violet/[0.05]", bar: "violet" },
};

function trackAccent(slug: string) {
  return tracks.find((track) => track.slug === slug)?.accent ?? "emerald";
}

export function LearnIndex() {
  const completed = useProgressStore((state) => state.lessonsCompleted);
  const [level, setLevel] = useState<"All" | Lesson["level"]>("All");

  const filtered = useMemo(
    () => lessons.filter((lesson) => level === "All" || lesson.level === level),
    [level],
  );
  const totalMinutes = lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Learning tracks
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Learn the pattern, not the answer.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Short, practical lessons from engineers who have commissioned real machines. Each
            lesson connects the theory to a problem you can solve immediately.
          </p>
          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
            {lessons.length} lessons · {tracks.length} tracks · {totalMinutes} minutes · {lessonTags.length} topics
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-panel/60 px-4 py-3">
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Completed</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {completed.filter((slug) => lessons.some((lesson) => lesson.slug === slug)).length}
              <span className="text-faint"> / {lessons.length}</span>
            </p>
          </div>
          <Progress
            value={(completed.filter((slug) => lessons.some((lesson) => lesson.slug === slug)).length / lessons.length) * 100}
            className="w-24"
          />
        </div>
      </div>

      <div className="mt-7 grid gap-3 lg:grid-cols-3">
        {tracks.map((track) => {
          const accent = accentClasses[trackAccent(track.slug)] ?? accentClasses.emerald;
          const trackLessons = lessons.filter((lesson) => track.lessons.includes(lesson.slug));
          const done = trackLessons.filter((lesson) => completed.includes(lesson.slug)).length;
          return (
            <div
              key={track.slug}
              className={cn(
                "relative overflow-hidden rounded-xl border bg-panel/60 p-5",
                accent.border,
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider",
                    accent.border,
                    accent.bg,
                    accent.text,
                  )}
                >
                  {track.level}
                </span>
                <span className={cn("font-mono text-[8px]", accent.text)}>{track.badge}</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink">{track.title}</h2>
              <p className="mt-1.5 min-h-[52px] text-[11px] leading-relaxed text-muted">
                {track.description}
              </p>
              <div className="mt-3">
                <div className="flex items-center justify-between font-mono text-[8px] text-faint">
                  <span>
                    {done}/{trackLessons.length} lessons
                  </span>
                  <span>{track.minutes} min</span>
                </div>
                <Progress
                  value={trackLessons.length ? (done / trackLessons.length) * 100 : 0}
                  tone={accent.bar}
                  className="mt-1.5"
                />
              </div>
              <div className="mt-4 space-y-1">
                {trackLessons.map((lesson) => (
                  <Link
                    key={lesson.slug}
                    href={`/learn/${lesson.slug}`}
                    className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[10px] text-muted transition hover:bg-white/[0.03] hover:text-ink"
                  >
                    {completed.includes(lesson.slug) ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-accent-bright" />
                    ) : (
                      <BookOpen className="h-3 w-3 shrink-0 text-faint" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                    <span className="ml-auto font-mono text-[7.5px] text-faint">{lesson.minutes}m</span>
                  </Link>
                ))}
              </div>
              <Link
                href={`/learn/${trackLessons[0]?.slug ?? lessons[0].slug}`}
                className="mt-3 inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline"
              >
                {done > 0 ? "Continue track" : "Start track"} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-r from-accent/[0.08] via-panel to-panel p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Badge tone="emerald">Study plan</Badge>
              <span className="font-mono text-[8.5px] text-faint">the canonical controls path</span>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-ink">Rungly 75</h2>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-muted">
              Seventy-five problems and the twelve patterns behind them. Bit logic, timers, state
              machines, analog, safety, and the debugging skills that only come from broken
              machines.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-36">
              <div className="flex items-center justify-between font-mono text-[8px] text-faint">
                <span>preview</span>
                <span>{completed.length} lessons</span>
              </div>
              <Progress value={(completed.length / 12) * 100} className="mt-1.5" />
            </div>
            <Link href="/problems" className={buttonStyles("primary", "md")}>
              Start plan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">All lessons</h2>
        <div className="flex items-center gap-1.5">
          {(["All", "Foundation", "Intermediate", "Advanced"] as const).map((item) => (
            <button
              key={item}
              onClick={() => setLevel(item)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[10px] transition",
                level === item
                  ? "border-accent/30 bg-accent/10 text-accent-bright"
                  : "border-line bg-surface/50 text-faint hover:text-ink",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-panel/50">
        {filtered.map((lesson, index) => {
          const isDone = completed.includes(lesson.slug);
          return (
            <Link
              key={lesson.slug}
              href={`/learn/${lesson.slug}`}
              className={cn(
                "group grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-white/[0.025] sm:grid-cols-[1fr_150px_90px_60px_24px]",
                index !== filtered.length - 1 && "border-b border-line/60",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border",
                    isDone
                      ? "border-accent/25 bg-accent/10 text-accent-bright"
                      : "border-line bg-surface text-faint",
                  )}
                >
                  {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink group-hover:text-accent-bright">
                    {lesson.title}
                  </p>
                  <p className="mt-0.5 truncate text-[9.5px] text-faint">{lesson.subtitle}</p>
                </div>
              </div>
              <div className="hidden items-center gap-1.5 sm:flex">
                <GraduationCap className="h-3 w-3 text-faint" />
                <span className="text-[9px] text-faint">{lesson.track}</span>
              </div>
              <div className="hidden sm:block">
                <Badge tone={lesson.level === "Foundation" ? "emerald" : lesson.level === "Intermediate" ? "cyan" : "violet"}>
                  {lesson.level}
                </Badge>
              </div>
              <span className="hidden font-mono text-[9px] text-faint sm:block">{lesson.minutes} min</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-faint transition group-hover:text-accent-bright" />
            </Link>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-amber/70" />
        <p className="text-[10px] text-faint">
          New lessons are added alongside each problem release. Have a request? Post it in{" "}
          <Link href="/discuss" className="text-accent-bright hover:underline">
            Discuss
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
