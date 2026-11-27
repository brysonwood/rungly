"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Code2,
  Copy,
  Cpu,
  Eye,
  FileCode2,
  History,
  Lightbulb,
  Lock,
  MessageSquare,
  Monitor,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { Problem } from "@/lib/data/problems";
import type { SubmissionRecord } from "@/lib/store/progress";
import { rungsToNeutralText } from "@/lib/plc/neutral";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/site/Avatar";
import { LadderView } from "@/components/ladder/LadderView";
import { Markdown } from "@/components/Markdown";
import { useToast } from "@/components/ui/toast";
import { cn, formatNumber, relativeTime } from "@/lib/utils";

type PaneTab = "description" | "editorial" | "solutions" | "submissions";

const tabs: { id: PaneTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "description", label: "Description", icon: FileCode2 },
  { id: "editorial", label: "Editorial", icon: BookOpen },
  { id: "solutions", label: "Solutions", icon: MessageSquare },
  { id: "submissions", label: "Submissions", icon: History },
];

function verdictTone(verdict: string) {
  if (verdict === "Accepted") return "emerald" as const;
  if (verdict === "Wrong Answer") return "rose" as const;
  return "amber" as const;
}

export function ProblemPane({
  problem,
  solved,
  submissions,
  onOpenHardware,
}: {
  problem: Problem;
  solved: boolean;
  submissions: SubmissionRecord[];
  onOpenHardware?: () => void;
}) {
  const [tab, setTab] = useState<PaneTab>("description");
  const [revealedHints, setRevealedHints] = useState(0);
  const [editorialRevealed, setEditorialRevealed] = useState(false);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const { toast } = useToast();
  const editorialUnlocked = solved || editorialRevealed;

  const problemSubmissions = useMemo(
    () => submissions.filter((submission) => submission.problemSlug === problem.slug),
    [submissions, problem.slug],
  );

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard", tone: "success" });
    } catch {
      toast({ title: "Clipboard unavailable", tone: "error" });
    }
  };

  const solutionCards = useMemo(() => {
    const cards: {
      id: string;
      author: string;
      name: string;
      gradient: string;
      votes: number;
      language: "Ladder" | "Structured Text";
      approach: string;
      code?: string;
      ladder?: typeof problem.solution.LADDER;
      scanUs: number;
    }[] = [];
    if (problem.solution.LADDER) {
      cards.push({
        id: "official-ladder",
        author: "marcus.logix",
        name: "Marcus Chen",
        gradient: "from-fuchsia-400 to-pink-500",
        votes: 318,
        language: "Ladder",
        approach:
          "Direct translation of the control intent. Ordered rungs, explicit state transitions, and no hidden scan-order dependencies.",
        ladder: problem.solution.LADDER,
        code: rungsToNeutralText(problem.solution.LADDER),
        scanUs: problem.scanBenchmarkUs,
      });
    }
    if (problem.solution.STRUCTURED_TEXT) {
      cards.push({
        id: "official-st",
        author: "st_sam",
        name: "Sam Whitaker",
        gradient: "from-indigo-400 to-purple-600",
        votes: 246,
        language: "Structured Text",
        approach:
          "Readable ST with a single source of truth. Good for state machines, math, and anything a maintenance tech will need to read at 2 a.m.",
        code: problem.solution.STRUCTURED_TEXT,
        scanUs: problem.scanBenchmarkUs * 0.94,
      });
    }
    return cards;
  }, [problem]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-panel/40">
      <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-line bg-surface/60 px-2 no-scrollbar">
        {tabs.map((item) => {
          const Icon = item.icon;
          const count = item.id === "submissions" ? problemSubmissions.length : undefined;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative flex h-10 shrink-0 items-center gap-1.5 px-2.5 text-[11px] font-medium transition",
                tab === item.id ? "text-ink" : "text-faint hover:text-muted",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {count ? (
                <span className="rounded bg-white/[0.05] px-1 font-mono text-[8px] text-faint">{count}</span>
              ) : null}
              {tab === item.id ? (
                <span className="absolute inset-x-2 -bottom-px h-px bg-accent" />
              ) : null}
            </button>
          );
        })}
        {solved ? (
          <span className="ml-auto mr-1 hidden shrink-0 items-center gap-1 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-[8px] text-accent-bright sm:inline-flex">
            <CheckCircle2 className="h-2.5 w-2.5" /> SOLVED
          </span>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {tab === "description" ? (
          <div className="p-4 sm:p-5">
            <div className="mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <DifficultyBadge difficulty={problem.difficulty} />
                {problem.categories.map((category) => (
                  <Badge key={category} tone="neutral">
                    {category}
                  </Badge>
                ))}
              </div>
              <h1 className="mt-3 text-xl font-semibold tracking-tight text-ink">{problem.title}</h1>
              <p className="mt-1 text-xs leading-relaxed text-muted">{problem.summary}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[9px] text-faint">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-accent/70" />
                  {problem.acceptance.toFixed(1)}% acceptance
                </span>
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-amber/70" />
                  {formatNumber(problem.solves)} solves
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3 w-3 text-cyan/70" />
                  {problem.scanBenchmarkUs.toFixed(1)} µs avg scan
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-violet/70" />
                  {problem.points} pts
                </span>
              </div>
            </div>

            <Markdown>{problem.description}</Markdown>

            <div className="mt-5 rounded-lg border border-line bg-surface/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-panel">
                  <Cpu className="h-3.5 w-3.5 text-accent" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold text-ink">{problem.controller ?? "Allen-Bradley CompactLogix 5380"}</p>
                  <p className="mt-0.5 font-mono text-[8px] text-faint">
                    {problem.tags.filter((tag) => tag.scope === "INPUT").length} inputs · {problem.tags.filter((tag) => tag.scope === "OUTPUT").length} outputs · {problem.plant === "NONE" ? "bench fixture" : `${problem.plant.toLowerCase()} plant`}
                  </p>
                </div>
                {onOpenHardware ? (
                  <button
                    onClick={onOpenHardware}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-2 text-[9px] text-muted transition hover:border-lineStrong hover:text-ink"
                  >
                    <Monitor className="h-3 w-3" /> View hardware
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              <h2 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink">
                <Code2 className="h-3.5 w-3.5 text-accent-bright" /> I/O specification
              </h2>
              <div className="overflow-hidden rounded-lg border border-line">
                <table className="w-full text-left text-[10.5px]">
                  <thead>
                    <tr className="border-b border-line bg-surface/70 font-mono text-[8px] uppercase tracking-wider text-faint">
                      <th className="px-2.5 py-2">Tag</th>
                      <th className="px-2.5 py-2">Type</th>
                      <th className="px-2.5 py-2">Direction</th>
                      <th className="px-2.5 py-2">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {problem.tags
                      .filter((tag) => tag.scope === "INPUT" || tag.scope === "OUTPUT")
                      .map((tag) => (
                        <tr key={tag.name} className="border-b border-line/50 last:border-b-0">
                          <td className="px-2.5 py-1.5 font-mono text-[10px] text-ink/90">{tag.name}</td>
                          <td className="px-2.5 py-1.5 font-mono text-[9px] text-cyan/80">{tag.dataType}</td>
                          <td className="px-2.5 py-1.5">
                            <Badge tone={tag.scope === "INPUT" ? "cyan" : "emerald"}>
                              {tag.scope === "INPUT" ? "Input" : "Output"}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-1.5 text-[10px] text-muted">
                            {tag.description ?? "—"}
                            {tag.unit ? ` (${tag.unit})` : ""}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink">
                <Lightbulb className="h-3.5 w-3.5 text-amber" /> Hints
              </h2>
              <div className="space-y-1.5">
                {problem.hints.map((hint, index) => {
                  const revealed = index < revealedHints;
                  return (
                    <div
                      key={hint}
                      className={cn(
                        "rounded-lg border px-3 py-2.5",
                        revealed ? "border-amber/20 bg-amber/[0.04]" : "border-line bg-surface/40",
                      )}
                    >
                      {revealed ? (
                        <div className="flex gap-2">
                          <span className="font-mono text-[9px] text-amber">0{index + 1}</span>
                          <p className="text-[11px] leading-relaxed text-muted">{hint}</p>
                        </div>
                      ) : (
                        <button
                          onClick={() => setRevealedHints(index + 1)}
                          className="flex w-full items-center justify-between text-left"
                        >
                          <span className="inline-flex items-center gap-2 text-[11px] text-faint">
                            <Lock className="h-3 w-3" /> Reveal hint {index + 1}
                          </span>
                          <ChevronDown className="h-3 w-3 text-faint" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-wider text-faint">
                <Briefcase className="h-3 w-3" /> Industries
              </span>
              {problem.industries.map((industry) => (
                <Badge key={industry} tone="outline">
                  {industry}
                </Badge>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-line bg-surface/50 p-3.5">
              <p className="text-[11px] font-medium text-ink">Want the pattern behind this problem?</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                Rungly lessons teach the underlying controls pattern, not just this one solution.
              </p>
              <Link
                href="/learn/relay-logic-foundations"
                className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-accent-bright hover:underline"
              >
                Open the learning track <ArrowUp className="h-3 w-3 rotate-45" />
              </Link>
            </div>
          </div>
        ) : null}

        {tab === "editorial" ? (
          <div className="p-4 sm:p-5">
            {editorialUnlocked ? (
              <>
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/[0.05] px-3 py-2">
                  <Sparkles className="h-3.5 w-3.5 text-accent-bright" />
                  <p className="text-[11px] text-accent-bright">Editorial unlocked</p>
                  <span className="ml-auto font-mono text-[9px] text-faint">official solution</span>
                </div>
                <Markdown>{problem.editorial}</Markdown>
                {problem.solution.LADDER ? (
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-[13px] font-semibold text-ink">Official ladder</h3>
                      <button
                        onClick={() => copy(rungsToNeutralText(problem.solution.LADDER ?? []))}
                        className="inline-flex items-center gap-1 text-[10px] text-faint hover:text-ink"
                      >
                        <Copy className="h-3 w-3" /> Copy neutral text
                      </button>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-line bg-[#080c14] scrollbar-thin">
                      <LadderView
                        rungs={problem.solution.LADDER}
                        tags={problem.tags}
                        readOnly
                        compact
                      />
                    </div>
                  </div>
                ) : null}
                {problem.solution.STRUCTURED_TEXT ? (
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-[13px] font-semibold text-ink">Official Structured Text</h3>
                      <button
                        onClick={() => copy(problem.solution.STRUCTURED_TEXT ?? "")}
                        className="inline-flex items-center gap-1 text-[10px] text-faint hover:text-ink"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-line bg-[#080c14] p-3 font-mono text-[10px] leading-relaxed text-[#b8c6d9] scrollbar-thin">
                      {problem.solution.STRUCTURED_TEXT}
                    </pre>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="flex flex-col items-center py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface">
                  <Lock className="h-5 w-5 text-faint" />
                </div>
                <h2 className="text-base font-semibold text-ink">Editorial locked</h2>
                <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-muted">
                  Accept this problem to unlock the official walkthrough, animated rung highlights, and
                  the reasoning behind the pattern.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => setEditorialRevealed(true)}
                >
                  <Eye className="h-3.5 w-3.5" /> Reveal anyway
                </Button>
                <div className="mt-6 w-full select-none space-y-2 blur-[5px]">
                  {problem.editorial.slice(0, 500).split("\n").map((line, index) => (
                    <div
                      key={index}
                      className="h-2.5 rounded bg-white/[0.06]"
                      style={{ width: `${65 + ((index * 17) % 30)}%` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {tab === "solutions" ? (
          <div className="space-y-3 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Community solutions</h2>
                <p className="mt-0.5 text-[10px] text-faint">
                  {solutionCards.length} accepted approaches · sorted by votes
                </p>
              </div>
              <Badge tone="emerald" dot>
                verified
              </Badge>
            </div>
            {solutionCards.map((card) => (
              <div key={card.id} className="overflow-hidden rounded-xl border border-line bg-surface/40">
                <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
                  <Avatar name={card.name} gradient={card.gradient} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-ink">{card.name}</p>
                    <p className="truncate font-mono text-[8.5px] text-faint">
                      @{card.author} · {card.scanUs.toFixed(1)} µs avg
                    </p>
                  </div>
                  <Badge tone={card.language === "Ladder" ? "emerald" : "cyan"}>{card.language}</Badge>
                  <button
                    onClick={() =>
                      setVotes((current) => ({
                        ...current,
                        [card.id]: (current[card.id] ?? card.votes) + 1,
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-1 font-mono text-[9px] text-muted hover:border-accent/30 hover:text-accent-bright"
                  >
                    <ArrowUp className="h-3 w-3" />
                    {votes[card.id] ?? card.votes}
                  </button>
                </div>
                <p className="border-b border-line/60 px-3 py-2 text-[10.5px] leading-relaxed text-muted">
                  {card.approach}
                </p>
                {card.ladder ? (
                  <div className="max-h-[260px] overflow-auto scrollbar-thin">
                    <LadderView rungs={card.ladder} tags={problem.tags} readOnly compact />
                  </div>
                ) : (
                  <pre className="max-h-[260px] overflow-auto p-3 font-mono text-[10px] leading-relaxed text-[#b8c6d9] scrollbar-thin">
                    {card.code}
                  </pre>
                )}
                <div className="flex items-center justify-between border-t border-line/60 px-3 py-1.5">
                  <span className="font-mono text-[8px] text-faint">
                    {card.language === "Ladder" ? "neutral text + visual" : "IEC 61131-3 style"}
                  </span>
                  <button
                    onClick={() => copy(card.code ?? "")}
                    className="inline-flex items-center gap-1 font-mono text-[8.5px] text-faint hover:text-ink"
                  >
                    <Copy className="h-2.5 w-2.5" /> copy
                  </button>
                </div>
              </div>
            ))}
            <div className="rounded-xl border border-dashed border-line p-4 text-center">
              <p className="text-[11px] text-muted">Have a faster scan?</p>
              <p className="mt-1 text-[10px] text-faint">Submit a solution and it will appear here after review.</p>
            </div>
          </div>
        ) : null}

        {tab === "submissions" ? (
          <div className="p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Your submissions</h2>
                <p className="mt-0.5 text-[10px] text-faint">
                  {problemSubmissions.length} attempts on this problem
                </p>
              </div>
              {problemSubmissions[0] ? (
                <Badge tone={verdictTone(problemSubmissions[0].verdict)} dot>
                  latest: {problemSubmissions[0].verdict}
                </Badge>
              ) : null}
            </div>
            {problemSubmissions.length === 0 ? (
              <div className="flex flex-col items-center py-14 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface">
                  <History className="h-4 w-4 text-faint" />
                </div>
                <p className="text-xs font-medium text-ink">No submissions yet</p>
                <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-muted">
                  Run the sandbox to test your logic, then submit to grade against hidden cases.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {problemSubmissions.map((submission) => (
                  <div
                    key={submission.id}
                    className="flex items-center gap-3 rounded-lg border border-line bg-surface/50 px-3 py-2.5"
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        submission.verdict === "Accepted"
                          ? "bg-accent-bright"
                          : submission.verdict === "Wrong Answer"
                            ? "bg-rose"
                            : "bg-amber",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-ink">{submission.verdict}</p>
                      <p className="mt-0.5 font-mono text-[8.5px] text-faint">
                        {submission.language} · {submission.passedCases}/{submission.totalCases} cases ·{" "}
                        {submission.scanUs.toFixed(1)} µs
                      </p>
                    </div>
                    <span className="font-mono text-[8.5px] text-faint">
                      {relativeTime(submission.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 rounded-lg border border-line bg-surface/30 p-3">
              <p className="font-mono text-[9px] uppercase tracking-wider text-faint">Scoring</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                Every submission is ranked on tests passed, average scan time, and tag footprint. Hidden
                cases include startup transients, chatter, and boundary values.
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
