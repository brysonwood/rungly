"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cpu,
  Gauge,
  Play,
  Pause,
  RefreshCw,
  RotateCcw,
  StepForward,
  Tags,
  X,
  Zap,
} from "lucide-react";
import type { Problem } from "@/lib/data/problems";
import { getProblemNeighbors } from "@/lib/data/problems";
import type { PLCProgram, TagDefinition } from "@/lib/plc/types";
import { compileSt } from "@/lib/plc/st";
import { flattenProgram } from "@/lib/plc/ladder-editing";
import { runAllTests } from "@/lib/plc/testbench";
import { useLadderProgram } from "@/lib/hooks/use-ladder-program";
import { usePlcRuntime } from "@/lib/hooks/use-plc-runtime";
import { useProgressStore, type Verdict } from "@/lib/store/progress";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { LadderEditor } from "@/components/ladder/LadderEditor";
import { StructuredTextEditor } from "@/components/workspace/StructuredTextEditor";
import { ProblemPane } from "@/components/workspace/ProblemPane";
import { Testbench, type ConsoleLog, type TestbenchTab } from "@/components/workspace/Testbench";
import { HardwareOverview } from "@/components/workspace/HardwareOverview";
import { TagDrawer } from "@/components/workspace/TagDrawer";
import { cn } from "@/lib/utils";

function logTime(): string {
  return new Date().toISOString().slice(11, 23);
}

function verdictFor(result: ReturnType<typeof runAllTests>): Verdict {
  if (result.compileErrors.length > 0) return "Compilation Error";
  if (result.fault) {
    return result.fault.toLowerCase().includes("watchdog") ? "Scan Watchdog Timeout" : "Runtime Fault";
  }
  return result.passed ? "Accepted" : "Wrong Answer";
}

export function Workspace({ problem }: { problem: Problem }) {
  const { toast } = useToast();
  const neighbors = getProblemNeighbors(problem.slug);
  const [language, setLanguage] = useState<"LADDER" | "STRUCTURED_TEXT">("LADDER");
  const [stCode, setStCode] = useState(problem.starter.STRUCTURED_TEXT);
  const [tags, setTags] = useState<TagDefinition[]>(problem.tags);
  const ladder = useLadderProgram(problem.starter.LADDER);
  const [tab, setTab] = useState<TestbenchTab>("cases");
  const [selectedCaseId, setSelectedCaseId] = useState(problem.tests[0]?.id ?? "");
  const [result, setResult] = useState<ReturnType<typeof runAllTests> | null>(null);
  const [resultMode, setResultMode] = useState<"visible" | "submit">("submit");
  const [grading, setGrading] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [hardwareOpen, setHardwareOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [logs, setLogs] = useState<ConsoleLog[]>([
    {
      id: "boot",
      time: logTime(),
      level: "info",
      message: "Workspace initialized · Allen-Bradley Logix · deterministic 10 ms scan",
    },
  ]);
  const [split, setSplit] = useState(40);
  const [dragging, setDragging] = useState(false);
  const [saved, setSaved] = useState(false);
  const splitRef = useRef<HTMLDivElement>(null);
  const seenWarnings = useRef(new Set<string>());
  const lastFault = useRef<string | undefined>(undefined);
  const previousRunning = useRef(false);
  const draftLoaded = useRef(false);
  const [hydrated, setHydrated] = useState(false);

  const drafts = useProgressStore((state) => state.drafts);
  const saveDraft = useProgressStore((state) => state.saveDraft);
  const addSubmission = useProgressStore((state) => state.addSubmission);
  const submissions = useProgressStore((state) => state.submissions);
  const solved = useProgressStore((state) => Boolean(state.solved[problem.slug]));
  const bookmarks = useProgressStore((state) => state.bookmarks);
  const toggleBookmark = useProgressStore((state) => state.toggleBookmark);
  const bookmarked = bookmarks.includes(problem.slug);

  useEffect(() => {
    const finish = () => setHydrated(true);
    const unsubscribe = useProgressStore.persist.onFinishHydration(finish);
    if (useProgressStore.persist.hasHydrated()) setHydrated(true);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!hydrated || draftLoaded.current) return;
    const draft = drafts[problem.slug];
    if (draft) {
      draftLoaded.current = true;
      setLanguage(draft.language);
      ladder.reset(draft.ladder);
      setStCode(draft.stCode);
      if (draft.tags) setTags(draft.tags);
    } else {
      draftLoaded.current = true;
    }
  }, [hydrated, drafts, problem.slug, ladder]);

  useEffect(() => {
    if (!hydrated || !draftLoaded.current) return;
    const timer = window.setTimeout(() => {
      saveDraft(problem.slug, {
        language,
        ladder: ladder.rungs,
        stCode,
        tags,
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1200);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [hydrated, language, ladder.rungs, stCode, tags, problem.slug, saveDraft]);

  const program = useMemo<PLCProgram>(
    () => ({
      dialect: problem.controller?.includes("AutomationDirect") ? "AUTOMATION_DIRECT" : "ALLEN_BRADLEY",
      language,
      scanTimeMs: 10,
      tags,
      rungs: ladder.rungs,
      stCode,
    }),
    [language, tags, ladder.rungs, stCode],
  );

  const runtime = usePlcRuntime(program);
  const compileErrors = useMemo(
    () => (language === "STRUCTURED_TEXT" ? compileSt(stCode).errors : []),
    [language, stCode],
  );

  const addLog = useCallback((level: ConsoleLog["level"], message: string) => {
    setLogs((current) => [
      ...current.slice(-199),
      { id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, time: logTime(), level, message },
    ]);
  }, []);

  useEffect(() => {
    for (const warning of runtime.warnings) {
      if (seenWarnings.current.has(warning)) continue;
      seenWarnings.current.add(warning);
      addLog("warn", warning);
    }
  }, [runtime.warnings, addLog]);

  useEffect(() => {
    if (runtime.fault && runtime.fault !== lastFault.current) {
      lastFault.current = runtime.fault;
      addLog("error", runtime.fault);
    }
  }, [runtime.fault, addLog]);

  useEffect(() => {
    if (runtime.running && !previousRunning.current) {
      addLog("info", "Sandbox running · press Pause or Step to inspect individual scans");
    } else if (!runtime.running && previousRunning.current) {
      addLog("info", `Sandbox paused at scan ${runtime.scanIndex}.`);
    }
    previousRunning.current = runtime.running;
  }, [runtime.running, runtime.scanIndex, addLog]);

  useEffect(() => {
    if (!dragging) return;
    const move = (event: PointerEvent) => {
      const rect = splitRef.current?.getBoundingClientRect();
      if (!rect) return;
      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      setSplit(Math.min(62, Math.max(27, percent)));
    };
    const up = () => setDragging(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging]);

  const handleAddTag = (tag: TagDefinition) => {
    if (tags.some((item) => item.name.toLowerCase() === tag.name.toLowerCase())) {
      toast({ title: "Tag already exists", description: tag.name, tone: "error" });
      return;
    }
    setTags((current) => [...current, tag]);
    addLog("info", `Created ${tag.dataType} tag "${tag.name}".`);
    toast({ title: `Tag ${tag.name} created`, description: tag.dataType, tone: "success" });
  };

  const handleRemoveTag = (name: string) => {
    const usedInLadder = flattenProgram(ladder.rungs).some((node) =>
      node.operands.some((operand) => operand === name || operand.startsWith(`${name}.`)),
    );
    const usedInSt = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(stCode);
    setTags((current) => current.filter((tag) => tag.name !== name));
    addLog("warn", `Removed tag "${name}".${usedInLadder || usedInSt ? " It is still referenced by your code." : ""}`);
  };

  const startSandbox = () => {
    if (language === "STRUCTURED_TEXT" && compileErrors.length > 0) {
      setTab("results");
      addLog("error", `Compilation error: ${compileErrors[0].message}`);
      toast({
        title: "Fix the compile error first",
        description: `Line ${compileErrors[0].line}: ${compileErrors[0].message}`,
        tone: "error",
      });
      return;
    }
    runtime.start();
  };

  const toggleRun = () => {
    if (runtime.running) runtime.pause();
    else startSandbox();
  };

  const step = () => {
    if (runtime.running) runtime.pause();
    runtime.step();
  };

  const resetSandbox = () => {
    runtime.reset();
    addLog("info", "Sandbox reset to scan 0.");
  };

  const runVisible = () => {
    const visible = problem.tests.filter((test) => !test.isHidden);
    const run = runAllTests(program, visible);
    setResult(run);
    setResultMode("visible");
    setTab("results");
    addLog(
      run.passed ? "success" : "warn",
      `Visible cases: ${run.cases.filter((item) => item.passed).length}/${run.cases.length} passed · ${run.avgScanUs.toFixed(1)} µs avg scan.`,
    );
  };

  const submit = () => {
    runtime.pause();
    setGrading(true);
    setResult(null);
    setResultMode("submit");
    setTab("results");
    addLog("info", "Submitting · replaying visible and hidden testbenches.");
    const capturedProgram = program;
    window.setTimeout(() => {
      const run = runAllTests(capturedProgram, problem.tests);
      const verdict = verdictFor(run);
      setResult(run);
      setGrading(false);
      const passedCases = run.cases.filter((item) => item.passed).length;
      addSubmission({
        problemSlug: problem.slug,
        problemTitle: problem.title,
        verdict,
        language: language === "LADDER" ? "Ladder" : "Structured Text",
        passedCases,
        totalCases: run.cases.length,
        scanUs: run.avgScanUs,
        tagCount: tags.length,
      });
      addLog(
        verdict === "Accepted" ? "success" : "error",
        `${verdict}: ${passedCases}/${run.cases.length} cases · ${run.passedChecks}/${run.totalChecks} checks · ${run.avgScanUs.toFixed(1)} µs avg scan.`,
      );
      if (verdict === "Accepted") {
        toast({
          title: "Accepted 🎉",
          description: `${problem.title} · ${run.avgScanUs.toFixed(1)} µs avg scan. Editorial unlocked.`,
          tone: "success",
        });
      } else {
        toast({
          title: verdict,
          description: run.fault ?? `${run.totalChecks - run.passedChecks} assertion(s) failed. Open the waveform to debug.`,
          tone: "error",
        });
      }
    }, 420);
  };

  const restoreStarter = () => {
    ladder.reset(problem.starter.LADDER);
    setStCode(problem.starter.STRUCTURED_TEXT);
    setTags(problem.tags);
    setResult(null);
    setRestoreOpen(false);
    addLog("warn", "Workspace restored to the starter program.");
    toast({ title: "Starter restored", tone: "success" });
  };

  const problemSubmissions = submissions.filter((submission) => submission.problemSlug === problem.slug);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-14 z-30 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="mx-auto flex h-11 max-w-[1400px] items-center gap-2 px-4 sm:px-6">
        <Link
          href="/problems"
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-faint transition hover:bg-white/5 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Problem set</span>
        </Link>
        <span className="h-4 w-px bg-line" />
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-[12.5px] font-semibold text-ink">{problem.title}</h1>
          <DifficultyBadge difficulty={problem.difficulty} />
          {problem.daily ? <Badge tone="amber" className="hidden sm:inline-flex">Daily Scan</Badge> : null}
          {solved ? <Badge tone="emerald">Solved</Badge> : null}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden font-mono text-[9px] text-faint md:inline">
            {problem.acceptance.toFixed(1)}% acceptance · {problem.points} pts
          </span>
          <button
            onClick={() => {
              toggleBookmark(problem.slug);
              toast({
                title: bookmarked ? "Removed from saved" : "Saved for later",
                tone: "info",
              });
            }}
            className="rounded-md p-1.5 text-faint transition hover:bg-white/5 hover:text-ink"
            title={bookmarked ? "Remove bookmark" : "Save problem"}
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-amber" /> : <Bookmark className="h-4 w-4" />}
          </button>
          {neighbors.previous ? (
            <Link
              href={`/problems/${neighbors.previous.slug}`}
              className="rounded-md p-1.5 text-faint transition hover:bg-white/5 hover:text-ink"
              title={neighbors.previous.title}
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
          ) : null}
          {neighbors.next ? (
            <Link
              href={`/problems/${neighbors.next.slug}`}
              className="rounded-md p-1.5 text-faint transition hover:bg-white/5 hover:text-ink"
              title={neighbors.next.title}
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
        </div>
      </div>

      <div
        ref={splitRef}
        className="relative mx-auto flex w-full max-w-[1400px] flex-col overflow-hidden px-2 py-2 sm:px-6 lg:grid lg:h-[calc(100vh-100px)]"
        style={{ gridTemplateColumns: `${split}% 1fr` }}
      >
        <div className="h-[64vh] min-h-0 min-w-0 border-b border-line lg:h-auto lg:border-b-0 lg:border-r">
          <ProblemPane problem={problem} solved={solved} submissions={problemSubmissions} onOpenHardware={() => setHardwareOpen(true)} />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden bg-bg p-2 lg:h-full">
          <div className="flex min-h-[430px] min-w-0 flex-[1.15] flex-col overflow-hidden rounded-xl border border-line bg-panel">
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-line bg-surface/60 px-2 py-1.5">
              <Segmented
                size="sm"
                value={language}
                onChange={(next) => {
                  setLanguage(next);
                  setResult(null);
                }}
                options={[
                  { value: "LADDER", label: "Ladder" },
                  { value: "STRUCTURED_TEXT", label: "Structured Text" },
                ]}
              />
              <span
                className="hidden items-center gap-1 rounded-md border border-line bg-panel px-1.5 py-1 font-mono text-[8px] text-faint sm:flex"
                title={problem.controller ?? "Allen-Bradley CompactLogix 5380"}
              >
                <Cpu className="h-2.5 w-2.5" />
                {problem.controller?.includes("AutomationDirect") ? "AutomationDirect" : "Allen-Bradley"}
              </span>
              {saved ? (
                <span className="hidden items-center gap-1 font-mono text-[8px] text-accent-bright/80 sm:flex">
                  <Cloud className="h-2.5 w-2.5" /> saved
                </span>
              ) : null}
              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={() => {
                    setTab("hardware");
                    setHardwareOpen(true);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted hover:border-lineStrong hover:text-ink"
                  title="Hardware overview"
                >
                  <Cpu className="h-3 w-3" /> Hardware
                </button>
                <button
                  onClick={() => setTagsOpen(true)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted hover:border-lineStrong hover:text-ink"
                >
                  <Tags className="h-3 w-3" /> Tags
                </button>
                <button
                  onClick={resetSandbox}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted hover:border-lineStrong hover:text-ink"
                  title="Reset sandbox to scan 0"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
                <button
                  onClick={() => setRestoreOpen(true)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted hover:border-lineStrong hover:text-ink"
                  title="Restore starter code"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <button
                  onClick={toggleRun}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[8.5px] transition",
                    runtime.running
                      ? "border-amber/30 bg-amber/10 text-amber"
                      : "border-accent/30 bg-accent/15 text-accent-bright hover:bg-accent/20",
                  )}
                >
                  {runtime.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {runtime.running ? "Pause" : "Run"}
                </button>
                <button
                  onClick={step}
                  disabled={runtime.running}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted hover:border-lineStrong hover:text-ink disabled:opacity-40"
                  title="Step one scan"
                >
                  <StepForward className="h-3 w-3" />
                </button>
                <select
                  value={runtime.speed}
                  onChange={(event) => runtime.setSpeed(Number(event.target.value) as 1 | 5 | 10)}
                  className="h-7 rounded-md border border-line bg-panel px-1 font-mono text-[8.5px] text-muted outline-none"
                  title="Sandbox speed"
                >
                  <option value={1}>1x</option>
                  <option value={5}>5x</option>
                  <option value={10}>10x</option>
                </select>
                <Button
                  size="sm"
                  variant="primary"
                  className="h-7 px-2 text-[10px]"
                  onClick={submit}
                  disabled={grading}
                >
                  {grading ? <Gauge className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                  Submit
                </Button>
              </div>
            </div>

            {language === "STRUCTURED_TEXT" && compileErrors.length > 0 ? (
              <div className="flex shrink-0 items-center gap-2 border-b border-rose/20 bg-rose/[0.06] px-3 py-1 font-mono text-[8.5px] text-rose">
                <X className="h-3 w-3" />
                Line {compileErrors[0].line}:{compileErrors[0].column} — {compileErrors[0].message}
              </div>
            ) : null}

            <div className="min-h-0 flex-1">
              {language === "LADDER" ? (
                <LadderEditor
                  rungs={ladder.rungs}
                  tags={tags}
                  values={runtime.values}
                  nodeStates={runtime.trace?.nodeStates}
                  rungStates={runtime.trace?.rungStates}
                  onChange={ladder.commit}
                  onAddTag={handleAddTag}
                  onUndo={ladder.undo}
                  onRedo={ladder.redo}
                  canUndo={ladder.canUndo}
                  canRedo={ladder.canRedo}
                  onRun={toggleRun}
                  className="h-full rounded-none border-0 bg-panel"
                />
              ) : (
                <StructuredTextEditor
                  value={stCode}
                  onChange={(next) => {
                    setStCode(next);
                    setResult(null);
                  }}
                  tags={runtime.tags}
                  values={runtime.values}
                  compileErrors={compileErrors}
                  onRun={toggleRun}
                  height="100%"
                />
              )}
            </div>
          </div>

          <div className="min-h-[300px] min-w-0 flex-[0.9]">
            <Testbench
              problem={problem}
              tab={tab}
              onTabChange={setTab}
              tests={problem.tests}
              selectedCaseId={selectedCaseId}
              onSelectCase={setSelectedCaseId}
              result={result}
              grading={grading}
              values={runtime.values}
              samples={runtime.samples}
              currentTimeMs={runtime.timeMs}
              tags={runtime.tags}
              rungs={ladder.rungs}
              rungStates={runtime.trace?.rungStates}
              inputs={runtime.inputs}
              setInput={runtime.setInput}
              logs={logs}
              running={runtime.running}
              scanIndex={runtime.scanIndex}
              fault={runtime.fault}
              onRunVisible={runVisible}
              onSubmit={submit}
              tagCount={tags.length}
              submissionMode={resultMode === "submit"}
            />
          </div>
        </div>

        <div
          onPointerDown={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          className={cn(
            "absolute bottom-0 top-0 z-20 hidden w-1 cursor-col-resize bg-transparent transition hover:bg-accent/40 lg:block",
            dragging && "bg-accent/50",
          )}
          style={{ left: `calc(${split}% - 2px)` }}
        />
      </div>

      <TagDrawer
        open={tagsOpen}
        onClose={() => setTagsOpen(false)}
        tags={tags}
        values={runtime.values}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
      />

      <Modal
        open={hardwareOpen}
        onClose={() => setHardwareOpen(false)}
        title="Hardware overview"
        description={`${problem.controller ?? "Allen-Bradley CompactLogix 5380"} · live I/O, process mimic, and the first point of divergence.`}
        size="xl"
      >
        <HardwareOverview
          problem={problem}
          tags={tags}
          values={{ ...runtime.inputs, ...runtime.values }}
          rungs={ladder.rungs}
          rungStates={runtime.trace?.rungStates}
          result={result}
          running={runtime.running}
          scanIndex={runtime.scanIndex}
          currentTimeMs={runtime.timeMs}
          selectedCaseId={selectedCaseId}
        />
      </Modal>

      <Modal
        open={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        title="Restore starter code?"
        description="Your current Ladder, Structured Text, and local tags will be replaced."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRestoreOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={restoreStarter}>
              <RotateCcw className="h-3.5 w-3.5" /> Restore starter
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted">
          Your submission history is kept. This only resets the editor and tags.
        </p>
      </Modal>
    </div>
  );
}
