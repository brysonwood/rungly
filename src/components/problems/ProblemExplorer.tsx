"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Circle,
  Filter,
  Search,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { problems, problemCategories, type Difficulty } from "@/lib/data/problems";
import { useProgressStore } from "@/lib/store/progress";
import { Badge, DifficultyBadge, difficultyTone } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { FilterPill, Segmented } from "@/components/ui/segmented";
import { Progress } from "@/components/ui/progress";
import { dailyChallenge } from "@/lib/data/challenges";
import { cn } from "@/lib/utils";

const difficulties: Difficulty[] = ["Easy", "Medium", "Hard", "Expert"];
type StatusFilter = "all" | "solved" | "unsolved" | "bookmarked";
type SortKey = "recommended" | "acceptance" | "difficulty";

export function ProblemExplorer() {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [showFilters, setShowFilters] = useState(false);
  const solved = useProgressStore((state) => state.solved);
  const bookmarks = useProgressStore((state) => state.bookmarks);
  const toggleBookmark = useProgressStore((state) => state.toggleBookmark);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = problems.filter((problem) => {
      if (difficulty !== "all" && problem.difficulty !== difficulty) return false;
      if (category !== "all" && !problem.categories.includes(category)) return false;
      if (status === "solved" && !solved[problem.slug]) return false;
      if (status === "unsolved" && solved[problem.slug]) return false;
      if (status === "bookmarked" && !bookmarks.includes(problem.slug)) return false;
      if (!q) return true;
      return (
        problem.title.toLowerCase().includes(q) ||
        problem.summary.toLowerCase().includes(q) ||
        problem.categories.some((item) => item.toLowerCase().includes(q)) ||
        problem.tags.some((tag) => tag.name.toLowerCase().includes(q))
      );
    });
    list = [...list].sort((a, b) => {
      if (sort === "acceptance") return b.acceptance - a.acceptance;
      if (sort === "difficulty") {
        return difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty);
      }
      if (sort === "recommended") {
        if (a.daily !== b.daily) return a.daily ? -1 : 1;
      }
      if (Boolean(solved[a.slug]) !== Boolean(solved[b.slug])) {
        return solved[a.slug] ? 1 : -1;
      }
      return difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty);
    });
    return list;
  }, [query, difficulty, category, status, sort, solved, bookmarks]);

  const solvedCount = Object.keys(solved).length;
  const activeFilters =
    (difficulty !== "all" ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (status !== "all" ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Problem set
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Real logic. Real consequences.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Every problem runs in a deterministic scan-cycle simulator. Solve in Ladder or
            Structured Text, then get graded on timing, state, and fault handling.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-panel/60 p-3">
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Your progress</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {solvedCount}
              <span className="text-faint"> / {problems.length}</span>
            </p>
          </div>
          <Progress value={(solvedCount / problems.length) * 100} className="w-28" />
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-3 lg:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search problems, patterns, tags…"
                className="h-9 w-full rounded-lg border border-line bg-panel pl-9 pr-8 text-xs text-ink outline-none placeholder:text-faint focus:border-accent/40"
              />
              {query ? (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterPill active={difficulty === "all"} onClick={() => setDifficulty("all")}>
                All
              </FilterPill>
              {difficulties.map((item) => (
                <FilterPill
                  key={item}
                  active={difficulty === item}
                  onClick={() => setDifficulty(difficulty === item ? "all" : item)}
                  count={problems.filter((problem) => problem.difficulty === item).length}
                >
                  {item}
                </FilterPill>
              ))}
            </div>
            <Button
              size="sm"
              variant={showFilters ? "secondary" : "outline"}
              onClick={() => setShowFilters((value) => !value)}
            >
              <Filter className="h-3.5 w-3.5" /> Filters
              {activeFilters ? (
                <span className="rounded-full bg-accent/15 px-1.5 font-mono text-[8px] text-accent-bright">
                  {activeFilters}
                </span>
              ) : null}
            </Button>
          </div>

          {showFilters ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-panel/50 p-2.5">
              <Segmented
                size="sm"
                value={status}
                onChange={(value) => setStatus(value as StatusFilter)}
                options={[
                  { value: "all", label: "All" },
                  { value: "solved", label: "Solved" },
                  { value: "unsolved", label: "Todo" },
                  { value: "bookmarked", label: "Saved" },
                ]}
              />
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-8 rounded-lg border border-line bg-surface px-2 text-[10px] text-muted outline-none"
              >
                <option value="all">All categories</option>
                {problemCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-8 rounded-lg border border-line bg-surface px-2 text-[10px] text-muted outline-none"
              >
                <option value="recommended">Recommended</option>
                <option value="acceptance">Acceptance</option>
                <option value="difficulty">Difficulty</option>
              </select>
              {activeFilters || status !== "all" ? (
                <button
                  onClick={() => {
                    setDifficulty("all");
                    setCategory("all");
                    setStatus("all");
                  }}
                  className="ml-auto text-[10px] text-faint hover:text-ink"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-panel/50">
            <div className="hidden grid-cols-[28px_minmax(0,1fr)_104px_92px_54px] items-center gap-2 border-b border-line bg-surface/60 px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-faint md:grid">
              <span>#</span>
              <span>Title</span>
              <span>Difficulty</span>
              <span>Acceptance</span>
              <span />
            </div>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <Search className="h-6 w-6 text-faint" />
                <p className="mt-3 text-sm text-ink">No problems match those filters.</p>
                <button
                  onClick={() => {
                    setQuery("");
                    setDifficulty("all");
                    setCategory("all");
                    setStatus("all");
                  }}
                  className="mt-2 text-[11px] text-accent-bright hover:underline"
                >
                  Reset everything
                </button>
              </div>
            ) : (
              filtered.map((problem, index) => {
                const isSolved = Boolean(solved[problem.slug]);
                const isBookmarked = bookmarks.includes(problem.slug);
                return (
                  <div
                    key={problem.slug}
                    className={cn(
                      "group relative grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 transition hover:bg-white/[0.025] md:grid-cols-[28px_minmax(0,1fr)_104px_92px_54px]",
                      index !== filtered.length - 1 && "border-b border-line/60",
                    )}
                  >
                    <span className="flex items-center justify-center">
                      {isSolved ? (
                        <CheckCircle2 className="h-4 w-4 text-accent-bright" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-faint/50" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/problems/${problem.slug}`}
                        className="absolute inset-0 z-0"
                        aria-label={problem.title}
                      />
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12px] font-medium text-ink group-hover:text-accent-bright">
                          {problem.title}
                        </span>
                        {problem.daily ? <Badge tone="amber">Daily</Badge> : null}
                        {isSolved ? <Badge tone="emerald">Solved</Badge> : null}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[8.5px] text-faint md:hidden">
                        {problem.categories.join(" · ")} · {problem.points} pts
                      </p>
                      <p className="mt-0.5 hidden truncate font-mono text-[8.5px] text-faint md:block xl:hidden">
                        {problem.categories.slice(0, 2).join(" · ")} · {problem.points} pts ·{" "}
                        {problem.scanBenchmarkUs.toFixed(1)} µs
                      </p>
                      <p className="mt-0.5 hidden truncate text-[9.5px] text-faint xl:block">
                        {problem.summary}
                      </p>
                    </div>
                    <div className="hidden md:block">
                      <DifficultyBadge difficulty={problem.difficulty} />
                    </div>
                    <div className="hidden items-center gap-1.5 md:flex">
                      <div className="h-1 w-10 overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            problem.difficulty === "Easy"
                              ? "bg-accent/60"
                              : problem.difficulty === "Medium"
                                ? "bg-amber/60"
                                : problem.difficulty === "Hard"
                                  ? "bg-rose/60"
                                  : "bg-violet/60",
                          )}
                          style={{ width: `${problem.acceptance}%` }}
                        />
                      </div>
                      <span className="font-mono text-[8.5px] text-faint">{problem.acceptance.toFixed(1)}%</span>
                    </div>
                    <div className="flex items-center gap-1 md:justify-end">
                      <button
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          toggleBookmark(problem.slug);
                        }}
                        className="relative z-10 rounded p-1 text-faint transition hover:bg-white/5 hover:text-amber"
                        aria-label={isBookmarked ? "Remove bookmark" : "Bookmark problem"}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className="h-3.5 w-3.5 text-amber" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <Link
                        href={`/problems/${problem.slug}`}
                        className="relative z-10 hidden rounded p-1 text-faint transition hover:text-accent-bright md:block"
                        aria-label={`Open ${problem.title}`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="mt-2 font-mono text-[8.5px] text-faint">
            {filtered.length} of {problems.length} problems · updated weekly
          </p>
        </div>

        <aside className="w-full shrink-0 space-y-3 lg:w-[290px]">
          <div className="rounded-xl border border-amber/20 bg-gradient-to-br from-amber/[0.07] to-panel p-4">
            <div className="flex items-center justify-between">
              <Badge tone="amber">Daily Scan</Badge>
              <Sparkles className="h-3.5 w-3.5 text-amber/70" />
            </div>
            <p className="mt-2 text-[12px] font-semibold text-ink">
              {problems.find((problem) => problem.slug === dailyChallenge.problemSlugs[0])?.title}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              Solve before midnight to keep your streak alive.
            </p>
            <Link
              href={`/challenges/${dailyChallenge.slug}`}
              className="mt-3 inline-flex items-center gap-1 text-[10px] text-amber hover:underline"
            >
              Open daily scan <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="rounded-xl border border-line bg-panel/60 p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Rungly 75</p>
              <Target className="h-3.5 w-3.5 text-accent/70" />
            </div>
            <p className="mt-2 text-[12px] font-semibold text-ink">The essentials, in order</p>
            <Progress value={(solvedCount / 75) * 100} className="mt-3" />
            <p className="mt-1.5 font-mono text-[8.5px] text-faint">
              {solvedCount} / 75 problems · {Math.max(0, 75 - solvedCount)} to go
            </p>
            <Link href="/learn" className="mt-3 inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline">
              Study the patterns <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="rounded-xl border border-line bg-panel/60 p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Community</p>
              <Trophy className="h-3.5 w-3.5 text-cyan/70" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: "acceptance", value: "54.3%" },
                { label: "avg scan", value: "14.2 µs" },
                { label: "engineers", value: "28.4k" },
                { label: "countries", value: "74" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-line bg-surface/50 p-2">
                  <p className="font-mono text-[7.5px] text-faint">{stat.label}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-ink">{stat.value}</p>
                </div>
              ))}
            </div>
            <Link href="/leaderboard" className="mt-3 inline-flex items-center gap-1 text-[10px] text-cyan hover:underline">
              View leaderboard <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="rounded-xl border border-line bg-panel/60 p-4">
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Dialects</p>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between rounded-lg border border-accent/20 bg-accent/[0.05] px-2 py-1.5">
                <span className="font-mono text-[9px] text-accent-bright">Allen-Bradley Logix</span>
                <Badge tone="emerald">live</Badge>
              </div>
              {["Siemens TIA", "IEC 61131-3", "Beckhoff TwinCAT"].map((dialect) => (
                <div key={dialect} className="flex items-center justify-between rounded-lg border border-line px-2 py-1.5">
                  <span className="font-mono text-[9px] text-faint">{dialect}</span>
                  <span className="font-mono text-[7.5px] text-faint/60">soon</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
