"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Gauge,
  ListChecks,
  Lock,
  MonitorPlay,
  Play,
  ShieldAlert,
  Terminal,
  Timer,
  Waves,
  XCircle,
  Zap,
  Cpu,
} from "lucide-react";
import type { Problem } from "@/lib/data/problems";
import type { CaseResult, TagDefinition, TestCase, TestRunResult } from "@/lib/plc/types";
import { cn, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Waveform, type WaveMarker, type WaveSignal } from "./Waveform";
import { HardwareOverview } from "./HardwareOverview";
import type { LadderRung } from "@/lib/plc/types";

export type TestbenchTab = "cases" | "results" | "waveform" | "hardware" | "console";

export interface ConsoleLog {
  id: string;
  time: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
}

const TAB_ITEMS: { id: TestbenchTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "cases", label: "Testcases", icon: ListChecks },
  { id: "results", label: "Results", icon: CheckCircle2 },
  { id: "waveform", label: "Waveform", icon: Waves },
  { id: "hardware", label: "Hardware", icon: Cpu },
  { id: "console", label: "Console", icon: Terminal },
];

function formatInputValue(value: boolean | number | undefined): string {
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function signalColor(scope: TagDefinition["scope"], digital: boolean): string {
  if (scope === "INPUT") return digital ? "rgb(var(--cyan))" : "rgb(var(--cyan) / 0.7)";
  if (scope === "OUTPUT") return digital ? "rgb(var(--accent))" : "rgb(var(--accent) / 0.7)";
  return digital ? "rgb(var(--violet))" : "rgb(var(--violet) / 0.7)";
}

function buildSignals(tags: TagDefinition[], values: Record<string, boolean | number>): WaveSignal[] {
  const signals: WaveSignal[] = [];
  for (const tag of tags) {
    if (signals.length >= 10) break;
    if (tag.scope === "SYSTEM") continue;
    if (tag.dataType === "TIMER" || tag.dataType === "COUNTER") {
      if (values[`${tag.name}.DN`] !== undefined) {
        signals.push({
          name: `${tag.name}.DN`,
          label: `${tag.name}.DN`,
          kind: "digital",
          color: "rgb(var(--violet))",
        });
      }
      continue;
    }
    const digital = tag.dataType === "BOOL";
    signals.push({
      name: tag.name,
      label: tag.unit ? `${tag.name} (${tag.unit})` : tag.name,
      kind: digital ? "digital" : "analog",
      color: signalColor(tag.scope, digital),
      unit: tag.unit,
    });
  }
  return signals;
}

function VerdictBanner({
  result,
  accepted,
  submission,
}: {
  result: TestRunResult;
  accepted: boolean;
  submission: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border p-4",
        accepted ? "border-accent/30 bg-accent/[0.06]" : "border-rose/25 bg-rose/[0.05]",
      )}
    >
      {accepted ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 22 }).map((_, index) => (
            <span
              key={index}
              className="absolute top-0 h-2 w-1 rounded-sm animate-confetti"
              style={{
                left: `${(index * 4.7) % 100}%`,
                animationDelay: `${(index % 7) * 0.09}s`,
                background: ["#B8A1E3", "#8FA7E8", "#D4A7B5", "#7C60B2"][index % 4],
              }}
            />
          ))}
        </div>
      ) : null}
      <div className="relative flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            accepted ? "border-accent/30 bg-accent/10" : "border-rose/30 bg-rose/10",
          )}
        >
          {accepted ? (
            <CheckCircle2 className="h-5 w-5 text-accent-bright" />
          ) : (
            <XCircle className="h-5 w-5 text-rose" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={cn("text-base font-semibold", accepted ? "text-accent-bright" : "text-rose")}>
              {accepted
                ? submission
                  ? "Accepted"
                  : "Visible cases passed"
                : result.fault
                  ? "Runtime Fault"
                  : "Wrong Answer"}
            </h2>
            <span className="font-mono text-[9px] text-faint">
              {result.cases.filter((item) => item.passed).length}/{result.cases.length} cases ·{" "}
              {result.passedChecks}/{result.totalChecks} checks
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {accepted
              ? submission
                ? "Every visible and hidden case passed. Your solution is eligible for the leaderboard."
                : "Visible cases passed, but hidden cases have not been graded. Submit when you are ready."
              : result.fault ?? "One or more assertions failed. Compare the waveform with the expected sequence."}
          </p>
        </div>
      </div>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface/50 p-2.5">
      <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-faint">
        <Icon className="h-3 w-3 text-accent/70" />
        {label}
      </div>
      <p className="mt-1 font-mono text-sm text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[8.5px] text-faint">{hint}</p> : null}
    </div>
  );
}

export function Testbench({
  problem,
  tab,
  onTabChange,
  tests,
  selectedCaseId,
  onSelectCase,
  result,
  grading,
  values,
  samples,
  currentTimeMs,
  tags,
  rungs,
  rungStates,
  inputs,
  setInput,
  logs,
  running,
  scanIndex,
  fault,
  onRunVisible,
  onSubmit,
  tagCount,
  submissionMode,
}: {
  problem: Problem;
  tab: TestbenchTab;
  onTabChange: (tab: TestbenchTab) => void;
  tests: TestCase[];
  selectedCaseId: string;
  onSelectCase: (id: string) => void;
  result: TestRunResult | null;
  grading: boolean;
  values: Record<string, boolean | number>;
  samples: { timeMs: number; values: Record<string, boolean | number> }[];
  currentTimeMs: number;
  tags: TagDefinition[];
  rungs: LadderRung[];
  rungStates?: Record<string, boolean>;
  inputs: Record<string, boolean | number>;
  setInput: (name: string, value: boolean | number) => void;
  logs: ConsoleLog[];
  running: boolean;
  scanIndex: number;
  fault?: string;
  onRunVisible: () => void;
  onSubmit: () => void;
  tagCount: number;
  submissionMode: boolean;
}) {
  const [ioOpen, setIoOpen] = useState(true);
  const consoleRef = useRef<HTMLDivElement>(null);
  const selectedCase = tests.find((test) => test.id === selectedCaseId) ?? tests[0];
  const selectedResult = result?.cases.find((item) => item.caseId === selectedCase?.id);

  const visibleTests = tests.filter((test) => !test.isHidden);
  const inputTags = tags.filter((tag) => tag.scope === "INPUT");

  const waveData = useMemo(() => {
    if (selectedResult && selectedResult.samples.length > 0 && !selectedResult.hidden) {
      return {
        samples: selectedResult.samples,
        duration: selectedCase?.durationMs,
        markers: [] as WaveMarker[],
        live: false,
      };
    }
    return {
      samples,
      duration: Math.max(1000, currentTimeMs + 100),
      markers: [] as WaveMarker[],
      live: true,
    };
  }, [selectedResult, selectedCase, samples, currentTimeMs]);

  const markers = useMemo<WaveMarker[]>(() => {
    if (!selectedCase || !selectedResult || selectedResult.hidden) return [];
    const resultMarkers: WaveMarker[] = [];
    for (const step of selectedCase.steps) {
      if (!step.expectedOutputs) continue;
      for (const tag of Object.keys(step.expectedOutputs)) {
        const failure = selectedResult.failures.find(
          (item) => item.timeMs === step.atTimeMs && item.tag === tag,
        );
        resultMarkers.push({
          timeMs: step.atTimeMs,
          ok: !failure,
          label: tag,
        });
      }
    }
    return resultMarkers;
  }, [selectedCase, selectedResult]);

  const signals = useMemo(
    () => buildSignals(tags, waveData.samples[0]?.values ?? values),
    [tags, waveData.samples, values],
  );

  useEffect(() => {
    if (tab === "console" && consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs, tab]);

  useEffect(() => {
    if (grading || result) onTabChange("results");
  }, [grading, result, onTabChange]);

  const accepted = Boolean(result?.passed);
  const percentile = result && accepted
    ? Math.max(11, Math.min(99, 94 - (result.avgScanUs / Math.max(1, problem.scanBenchmarkUs) - 1) * 24))
    : null;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-panel/60">
      <div className="shrink-0 border-b border-line bg-surface/50">
        <div className="flex items-center gap-3 px-3 py-1.5">
          <button
            onClick={() => setIoOpen((value) => !value)}
            className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-wider text-faint hover:text-muted"
          >
            Force I/O
            {ioOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          <span className="h-3 w-px bg-line" />
          <div className="flex items-center gap-2 font-mono text-[8.5px]">
            <span
              className={cn(
                "inline-flex items-center gap-1",
                fault ? "text-rose" : running ? "text-accent-bright" : "text-faint",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  fault ? "bg-rose" : running ? "animate-pulse bg-accent-bright" : "bg-faint/60",
                )}
              />
              {fault ? "FAULT" : running ? "RUNNING" : "READY"}
            </span>
            <span className="text-faint/60">·</span>
            <span className="text-muted">scan {scanIndex}</span>
            <span className="text-faint/60">·</span>
            <span className="text-muted">{(currentTimeMs / 1000).toFixed(2)}s</span>
            <span className="text-faint/60">·</span>
            <span className="text-faint">10 ms/scan</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="hidden items-center gap-1 rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[8px] text-faint sm:flex">
              <Zap className="h-2.5 w-2.5" /> deterministic
            </span>
            <Button size="sm" variant="ghost" onClick={onRunVisible} disabled={grading}>
              <Play className="h-3 w-3" /> Run visible
            </Button>
            <Button size="sm" variant="primary" onClick={onSubmit} disabled={grading}>
              {grading ? <Timer className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />}
              Submit
            </Button>
          </div>
        </div>

        {ioOpen ? (
          <div className="flex items-start gap-2 overflow-x-auto border-t border-line/60 px-3 py-2 no-scrollbar">
            <span className="mt-1.5 shrink-0 font-mono text-[8px] uppercase tracking-wider text-faint">
              Inputs
            </span>
            {inputTags.length === 0 ? (
              <span className="mt-1 text-[10px] text-faint">No writable inputs on this problem.</span>
            ) : null}
            {inputTags.map((tag) => {
              if (tag.dataType === "BOOL") {
                const on = Boolean(inputs[tag.name] ?? values[tag.name]);
                return (
                  <button
                    key={tag.name}
                    onClick={() => setInput(tag.name, !on)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[9px] transition",
                      on
                        ? "border-cyan/35 bg-cyan/10 text-cyan"
                        : "border-line bg-panel text-faint hover:border-lineStrong",
                    )}
                    title={tag.description}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        on ? "bg-cyan shadow-[0_0_7px_rgba(34,211,238,.7)]" : "bg-faint/40",
                      )}
                    />
                    {tag.name}
                    <span className="text-[7.5px] opacity-60">{on ? "T" : "F"}</span>
                  </button>
                );
              }
              if (tag.dataType === "TIMER" || tag.dataType === "COUNTER") return null;
              const min = tag.min ?? 0;
              const max = tag.max ?? (tag.unit === "%" ? 100 : 100);
              const value = Number(inputs[tag.name] ?? values[tag.name] ?? 0);
              return (
                <div
                  key={tag.name}
                  className="flex shrink-0 items-center gap-2 rounded-md border border-line bg-panel px-2 py-1"
                >
                  <span className="font-mono text-[9px] text-muted">{tag.name}</span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={value}
                    onChange={(event) => setInput(tag.name, Number(event.target.value))}
                    className="h-1 w-20 accent-emerald-400"
                  />
                  <input
                    type="number"
                    value={Number(value.toFixed(2))}
                    min={min}
                    max={max}
                    onChange={(event) => setInput(tag.name, Number(event.target.value))}
                    className="h-5 w-14 rounded border border-line bg-bg px-1 font-mono text-[8.5px] text-ink outline-none"
                  />
                  {tag.unit ? <span className="font-mono text-[8px] text-faint">{tag.unit}</span> : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 border-b border-line px-2">
        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "relative flex h-9 items-center gap-1.5 px-2.5 text-[10px] font-medium transition",
                tab === item.id ? "text-ink" : "text-faint hover:text-muted",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.id === "results" && result ? (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    result.passed ? "bg-accent-bright" : "bg-rose",
                  )}
                />
              ) : null}
              {item.id === "console" && logs.some((log) => log.level === "error") ? (
                <span className="h-1.5 w-1.5 rounded-full bg-rose" />
              ) : null}
              {tab === item.id ? <span className="absolute inset-x-2 -bottom-px h-px bg-accent" /> : null}
            </button>
          );
        })}
        <span className="ml-auto hidden font-mono text-[8px] text-faint/60 sm:block">
          {tests.length} cases · {tests.filter((test) => test.isHidden).length} hidden
        </span>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        {tab === "cases" ? (
          <div className="flex h-full min-h-0 min-w-0">
            <div className="w-[190px] shrink-0 overflow-y-auto border-r border-line p-2 scrollbar-thin">
              {tests.map((test, index) => {
                const caseResult = result?.cases.find((item) => item.caseId === test.id);
                const active = selectedCase?.id === test.id;
                return (
                  <button
                    key={test.id}
                    onClick={() => onSelectCase(test.id)}
                    className={cn(
                      "mb-1 flex w-full items-start gap-2 rounded-lg border px-2 py-1.5 text-left transition",
                      active
                        ? "border-accent/25 bg-accent/[0.06]"
                        : "border-transparent hover:border-line hover:bg-white/[0.025]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[7px]",
                        caseResult?.passed
                          ? "bg-accent/15 text-accent-bright"
                          : caseResult
                            ? "bg-rose/15 text-rose"
                            : "bg-white/[0.05] text-faint",
                      )}
                    >
                      {caseResult?.passed ? "✓" : caseResult ? "×" : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span className="truncate text-[10px] text-ink">
                          {test.isHidden ? `Hidden case ${index + 1}` : test.name}
                        </span>
                        {test.isHidden ? <Lock className="h-2.5 w-2.5 shrink-0 text-faint" /> : null}
                      </span>
                      <span className="mt-0.5 block font-mono text-[8px] text-faint">
                        {test.durationMs} ms · {test.steps.length} steps
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="min-w-0 flex-1 overflow-y-auto p-3 scrollbar-thin">
              {selectedCase ? (
                selectedCase.isHidden ? (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                    <Lock className="mb-2 h-6 w-6 text-faint" />
                    <p className="text-xs font-medium text-ink">Hidden test case</p>
                    <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-muted">
                      Details are intentionally hidden. Submit to see whether your logic survives this
                      case.
                    </p>
                    {selectedResult ? (
                      <Badge tone={selectedResult.passed ? "emerald" : "rose"} className="mt-3">
                        {selectedResult.passed ? "Passed" : "Failed"}
                      </Badge>
                    ) : null}
                  </div>
                ) : (
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-ink">{selectedCase.name}</h3>
                        <p className="mt-0.5 text-[9.5px] text-faint">
                          {selectedCase.description ?? "Stimulus and expected outputs for this case."}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[8px] text-faint">
                        <Badge tone="outline">{selectedCase.durationMs} ms</Badge>
                        <Badge tone="outline">{selectedCase.scanStepMs ?? 10} ms scan</Badge>
                      </div>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-line scrollbar-thin">
                      <table className="w-full min-w-[420px] text-left text-[9.5px]">
                        <thead>
                          <tr className="border-b border-line bg-surface/70 font-mono text-[7.5px] uppercase tracking-wider text-faint">
                            <th className="px-2 py-1.5">Time</th>
                            <th className="px-2 py-1.5">Set inputs</th>
                            <th className="px-2 py-1.5">Expected outputs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedCase.steps.map((step, index) => (
                            <tr key={index} className="border-b border-line/50 last:border-b-0">
                              <td className="whitespace-nowrap px-2 py-1.5 font-mono text-cyan/80">
                                {step.atTimeMs} ms
                              </td>
                              <td className="px-2 py-1.5 font-mono text-[9px] text-muted">
                                {step.setInputs
                                  ? Object.entries(step.setInputs)
                                      .map(([name, value]) => `${name}=${formatInputValue(value)}`)
                                      .join(", ")
                                  : "—"}
                              </td>
                              <td className="px-2 py-1.5 font-mono text-[9px]">
                                {step.expectedOutputs ? (
                                  <div className="flex flex-wrap gap-1">
                                    {Object.entries(step.expectedOutputs).map(([name, value]) => (
                                      <span
                                        key={name}
                                        className="rounded bg-accent/[0.06] px-1 py-0.5 text-accent-bright/80"
                                      >
                                        {name}={formatInputValue(value)}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  "—"
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-[9px] text-faint">
                        Visible cases are examples. Grading also runs hidden cases.
                      </p>
                      <Button size="sm" variant="secondary" onClick={onRunVisible} disabled={grading}>
                        <Play className="h-3 w-3" /> Run visible cases
                      </Button>
                    </div>
                  </div>
                )
              ) : (
                <div className="py-10 text-center text-xs text-faint">No test cases available.</div>
              )}
            </div>
          </div>
        ) : null}

        {tab === "results" ? (
          <div className="h-full overflow-y-auto p-3 scrollbar-thin">
            {grading ? (
              <div className="flex h-full flex-col items-center justify-center py-12">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/25 bg-accent/[0.06]">
                  <Gauge className="h-7 w-7 animate-pulse-soft text-accent-bright" />
                </div>
                <p className="mt-4 text-sm font-medium text-ink">Grading submission</p>
                <p className="mt-1 font-mono text-[9px] text-faint">
                  running visible + hidden testbenches · replaying scan cycles
                </p>
                <div className="relative mt-5 h-1 w-56 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="absolute inset-y-0 w-1/2 animate-shimmer rounded-full bg-gradient-to-r from-transparent via-accent to-transparent" />
                </div>
              </div>
            ) : result ? (
              <div className="space-y-3">
                <VerdictBanner result={result} accepted={accepted} submission={submissionMode} />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Metric
                    icon={ListChecks}
                    label="Cases"
                    value={`${result.cases.filter((item) => item.passed).length}/${result.cases.length}`}
                    hint={`${result.passedChecks}/${result.totalChecks} assertions`}
                  />
                  <Metric
                    icon={Clock3}
                    label="Avg scan"
                    value={`${result.avgScanUs.toFixed(1)} µs`}
                    hint={`${formatNumber(result.totalScans)} scans`}
                  />
                  <Metric
                    icon={TrophyIcon}
                    label="Percentile"
                    value={percentile === null ? "—" : `${percentile.toFixed(1)}%`}
                    hint="scan efficiency"
                  />
                  <Metric icon={TagIcon} label="Tag footprint" value={String(tagCount)} hint="declared tags" />
                </div>

                {result.compileErrors.length > 0 ? (
                  <div className="rounded-lg border border-rose/25 bg-rose/[0.05] p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-rose">
                      <AlertTriangle className="h-3.5 w-3.5" /> Compilation errors
                    </p>
                    {result.compileErrors.map((error) => (
                      <p key={`${error.line}-${error.column}`} className="mt-1 font-mono text-[9px] text-muted">
                        Line {error.line}:{error.column} — {error.message}
                      </p>
                    ))}
                  </div>
                ) : null}

                <div className="rounded-lg border border-line">
                  <div className="flex items-center justify-between border-b border-line bg-surface/60 px-3 py-1.5">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-faint">
                      Test case breakdown
                    </span>
                    <span className="font-mono text-[8px] text-faint">
                      {accepted ? "all green" : "review failures"}
                    </span>
                  </div>
                  <div className="divide-y divide-line/50">
                    {result.cases.map((caseResult, index) => (
                      <CaseRow
                        key={caseResult.caseId}
                        result={caseResult}
                        index={index}
                        test={tests.find((test) => test.id === caseResult.caseId)}
                      />
                    ))}
                  </div>
                </div>

                {!accepted ? (
                  <div className="rounded-lg border border-line bg-surface/30 p-3">
                    <p className="text-[10px] leading-relaxed text-muted">
                      <span className="font-medium text-ink">Debug tip:</span> open the{" "}
                      <button
                        onClick={() => onTabChange("waveform")}
                        className="text-accent-bright underline decoration-accent/30 underline-offset-2"
                      >
                        waveform tab
                      </button>{" "}
                      and compare the first failing edge. Most timing bugs are one scan early or one
                      latch too shallow.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/20 bg-accent/[0.04] p-3">
                    <CheckCircle2 className="h-4 w-4 text-accent-bright" />
                    <p className="text-[10.5px] text-muted">
                      {submissionMode
                        ? "Editorial unlocked. Your accept was saved to the local submission history."
                        : "Visible cases passed. Submit to grade the hidden suite."}
                    </p>
                    <button
                      onClick={() => onTabChange("waveform")}
                      className="ml-auto text-[10px] text-accent-bright hover:underline"
                    >
                      Inspect waveform
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface">
                  <ShieldAlert className="h-5 w-5 text-faint" />
                </div>
                <p className="text-xs font-medium text-ink">No submission yet</p>
                <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-muted">
                  Run visible cases to debug, or submit to grade against the hidden suite.
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={onRunVisible}>
                    <Play className="h-3 w-3" /> Run visible
                  </Button>
                  <Button size="sm" variant="primary" onClick={onSubmit}>
                    Submit solution
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {tab === "waveform" ? (
          <div className="h-full overflow-auto p-3 scrollbar-thin">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-ink">
                  {selectedResult && !selectedResult.hidden
                    ? selectedCase?.name
                    : "Live sandbox waveform"}
                </p>
                <p className="mt-0.5 text-[9px] text-faint">
                  {selectedResult && !selectedResult.hidden
                    ? `${selectedResult.samples.length} samples · expected assertions marked`
                    : `${samples.length} samples · last ${(Math.max(currentTimeMs, 1000) / 1000).toFixed(1)}s`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge tone={running ? "emerald" : "neutral"} dot>
                  {running ? "live" : "paused"}
                </Badge>
                <Badge tone="outline">{signals.length} signals</Badge>
              </div>
            </div>
            <Waveform
              samples={waveData.samples}
              signals={signals}
              durationMs={waveData.duration}
              currentTimeMs={waveData.live ? currentTimeMs : undefined}
              markers={markers}
            />
            <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[8.5px] text-faint">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rotate-45 bg-accent-bright" /> expected pass
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rotate-45 bg-rose" /> expected fail
              </span>
              <span>hover the plot to inspect values</span>
            </div>
          </div>
        ) : null}

        {tab === "hardware" ? (
          <div className="h-full overflow-auto p-3 scrollbar-thin">
            <HardwareOverview
              problem={problem}
              tags={tags}
              values={{ ...inputs, ...values }}
              rungs={rungs}
              rungStates={rungStates}
              result={result}
              running={running}
              scanIndex={scanIndex}
              currentTimeMs={currentTimeMs}
              selectedCaseId={selectedCaseId}
            />
          </div>
        ) : null}

        {tab === "console" ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line/60 bg-surface/40 px-3 py-1.5">
              <span className="font-mono text-[8px] uppercase tracking-wider text-faint">
                Runtime console
              </span>
              <span className="font-mono text-[8px] text-faint">
                {fault ? <span className="text-rose">1 fault</span> : "no faults"}
              </span>
            </div>
            <div ref={consoleRef} className="min-h-0 flex-1 overflow-y-auto p-2 font-mono text-[10px] scrollbar-thin">
              {logs.length === 0 ? (
                <p className="p-4 text-center text-[10px] text-faint">No console output yet.</p>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className={cn(
                      "flex gap-2 rounded px-1.5 py-0.5 leading-relaxed",
                      log.level === "error" && "bg-rose/[0.06]",
                      log.level === "warn" && "bg-amber/[0.04]",
                    )}
                  >
                    <span className="shrink-0 text-faint/50">{log.time}</span>
                    <span
                      className={cn(
                        "shrink-0",
                        log.level === "error"
                          ? "text-rose"
                          : log.level === "warn"
                            ? "text-amber"
                            : log.level === "success"
                              ? "text-accent-bright"
                              : "text-cyan/80",
                      )}
                    >
                      {log.level === "error"
                        ? "ERR"
                        : log.level === "warn"
                          ? "WRN"
                          : log.level === "success"
                            ? "OK "
                            : "INF"}
                    </span>
                    <span className="text-muted">{log.message}</span>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-line/60 bg-surface/40 px-3 py-1.5 font-mono text-[8px] text-faint">
              engine v0.1 · 200k op watchdog · deterministic scan
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CaseRow({
  result,
  index,
  test,
}: {
  result: CaseResult;
  index: number;
  test?: TestCase;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-white/[0.02]"
      >
        <span
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
            result.passed ? "bg-accent/15 text-accent-bright" : "bg-rose/15 text-rose",
          )}
        >
          {result.passed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[10px] text-ink">
              {result.hidden ? `Hidden case ${index + 1}` : result.name}
            </span>
            {result.hidden ? <Lock className="h-2.5 w-2.5 text-faint" /> : null}
          </span>
          <span className="mt-0.5 block font-mono text-[8px] text-faint">
            {result.passedChecks}/{result.totalChecks} checks · {result.scanCount} scans ·{" "}
            {result.avgScanUs.toFixed(1)} µs
          </span>
        </span>
        <ChevronDown className={cn("h-3 w-3 text-faint transition", open && "rotate-180")} />
      </button>
      {open ? (
        <div className="border-t border-line/40 bg-surface px-4 py-2">
          {result.hidden ? (
            <p className="font-mono text-[9px] text-faint">
              Hidden details are not exposed. {result.passed ? "Case passed." : "Case failed."}
            </p>
          ) : result.failures.length > 0 ? (
            <div className="space-y-1">
              {result.failures.slice(0, 6).map((failure, failureIndex) => (
                <p key={failureIndex} className="font-mono text-[9px] text-rose/90">
                  {failure.timeMs} ms — {failure.message}
                </p>
              ))}
            </div>
          ) : (
            <p className="font-mono text-[9px] text-accent-bright/80">
              All assertions passed{test ? ` · ${test.steps.length} stimulus steps` : ""}.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function TrophyIcon({ className }: { className?: string }) {
  return <ShieldAlert className={className} />;
}

function TagIcon({ className }: { className?: string }) {
  return <Gauge className={className} />;
}
