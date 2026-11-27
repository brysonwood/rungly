"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Circle,
  FlaskConical,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Target,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import type { Scenario } from "@/lib/data/scenarios";
import { getProblemBySlug } from "@/lib/data/problems";
import type { PLCProgram, TagDefinition } from "@/lib/plc/types";
import { useLadderProgram } from "@/lib/hooks/use-ladder-program";
import { usePlcRuntime } from "@/lib/hooks/use-plc-runtime";
import { useProgressStore } from "@/lib/store/progress";
import { clamp } from "@/lib/plc/util";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { LadderEditor } from "@/components/ladder/LadderEditor";
import { PlantVisualizer } from "@/components/workspace/PlantVisualizer";
import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

type ObjectiveStatus = "pending" | "pass" | "fail";
type Tone = "info" | "warn" | "error" | "success";
interface ScenarioLog {
  time: string;
  level: Tone;
  message: string;
}

function nowLabel() {
  return new Date().toISOString().slice(11, 19);
}

function boolAt(rt: ReturnType<typeof usePlcRuntime>, name: string): boolean {
  const value = rt.runtime.current?.flattenValues()[name];
  return value === true || value === 1;
}

function numAt(rt: ReturnType<typeof usePlcRuntime>, name: string, fallback = 0): number {
  const value = rt.runtime.current?.flattenValues()[name];
  return typeof value === "number" ? value : fallback;
}

export function ScenarioWorkspace({ scenario }: { scenario: Scenario }) {
  const { toast } = useToast();
  const [tags, setTags] = useState<TagDefinition[]>(scenario.tags);
  const ladder = useLadderProgram(scenario.starter.LADDER);
  const program = useMemo<PLCProgram>(
    () => ({
      dialect: "ALLEN_BRADLEY",
      language: "LADDER",
      scanTimeMs: 10,
      tags,
      rungs: ladder.rungs,
    }),
    [tags, ladder.rungs],
  );
  const runtime = usePlcRuntime(program);
  const [guided, setGuided] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [lagging, setLagging] = useState(false);
  const [logs, setLogs] = useState<ScenarioLog[]>([]);
  const objectiveState = useRef<Record<string, ObjectiveStatus>>(
    Object.fromEntries(scenario.objectives.map((objective) => [objective.id, "pending"])),
  );
  const [objectives, setObjectives] = useState<Record<string, ObjectiveStatus>>(
    objectiveState.current,
  );
  const timers = useRef<number[]>([]);
  const [jam, setJam] = useState(false);
  const [level, setLevel] = useState(50);
  const levelRef = useRef(50);
  const drawRef = useRef(0);
  const [draw, setDraw] = useState(false);
  const stats = useRef({
    overflow: false,
    dry: false,
    highViolation: false,
    sawFillLow: false,
    sawCloseHigh: false,
    fillTransitions: 0,
    lastFill: false,
    started: false,
  });
  const completed = useProgressStore((state) => state.scenariosCompleted[scenario.slug]);
  const completeScenario = useProgressStore((state) => state.completeScenario);

  const addLog = useCallback((level: Tone, message: string) => {
    setLogs((current) => [...current.slice(-60), { time: nowLabel(), level, message }]);
  }, []);

  const readyLogged = useRef(false);
  useEffect(() => {
    if (readyLogged.current) return;
    readyLogged.current = true;
    addLog("info", "Scenario lab ready. Read the brief, then run the guided test.");
  }, [addLog]);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  }, []);

  const schedule = useCallback((delay: number, action: () => void) => {
    const timer = window.setTimeout(action, delay);
    timers.current.push(timer);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const setObjective = useCallback((id: string, status: ObjectiveStatus) => {
    if (objectiveState.current[id] === "fail") return;
    objectiveState.current = { ...objectiveState.current, [id]: status };
    setObjectives({ ...objectiveState.current });
  }, []);

  const resetStats = () => {
    stats.current = {
      overflow: false,
      dry: false,
      highViolation: false,
      sawFillLow: false,
      sawCloseHigh: false,
      fillTransitions: 0,
      lastFill: false,
      started: false,
    };
  };

  const resetScenario = useCallback(
    (silent = false) => {
      clearTimers();
      runtime.pause();
      runtime.reset();
      setGuided(false);
      setResultOpen(false);
      setLagging(false);
      objectiveState.current = Object.fromEntries(
        scenario.objectives.map((objective) => [objective.id, "pending"]),
      );
      setObjectives({ ...objectiveState.current });
      setJam(false);
      drawRef.current = 0;
      setDraw(false);
      setLevel(50);
      levelRef.current = 50;
      resetStats();
      if (!silent) addLog("info", "Scenario reset. Plant returned to its starting state.");
    },
    [addLog, clearTimers, runtime, scenario.objectives],
  );

  const finishGuided = useCallback(
    (rt: ReturnType<typeof usePlcRuntime>) => {
      rt.pause();
      const passed = Object.values(objectiveState.current).filter((status) => status === "pass").length;
      const total = scenario.objectives.length;
      const finalScore = Math.round((passed / total) * 100);
      setScore(finalScore);
      setGuided(false);
      setResultOpen(true);
      addLog(
        finalScore === 100 ? "success" : "warn",
        `Guided test complete · ${passed}/${total} objectives passed · score ${finalScore}.`,
      );
      if (finalScore === 100) {
        completeScenario(scenario.slug, finalScore);
        toast({
          title: "Scenario complete",
          description: `${scenario.title} · ${finalScore}/100`,
          tone: "success",
        });
      }
    },
    [addLog, completeScenario, scenario.objectives.length, scenario.slug, scenario.title, toast],
  );

  const beginGuided = () => {
    resetScenario(true);
    setGuided(true);
    addLog("info", "Guided test started. The plant will inject faults automatically.");
    runtime.reset();
    if (scenario.plant === "TANK") {
      levelRef.current = 50;
      setLevel(50);
      runtime.setInput("Level_Sensor", 50);
    } else {
      runtime.setInput("Run_Cmd", true);
      runtime.setInput("E_Stop_OK", true);
      runtime.setInput("Photo_Eye", false);
      runtime.setInput("Reset_PB", false);
    }
    runtime.start();

    if (scenario.slug === "packaging-jam-recovery") {
      schedule(1000, () => {
        setJam(true);
        runtime.setInput("Photo_Eye", true);
        addLog("warn", "Jam injected under the photo-eye.");
      });
      schedule(1300, () => {
        const passed = !boolAt(runtime, "Conveyor_Motor");
        setObjective("trip", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: conveyor stopped on jam." : "Conveyor kept running with a jam present.");
      });
      schedule(2500, () => {
        runtime.setInput("Reset_PB", true);
        addLog("info", "Operator pressed Reset while the eye is still blocked.");
      });
      schedule(2800, () => {
        const passed = boolAt(runtime, "Alarm_Stack");
        setObjective("reset-interlock", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: reset blocked while jammed." : "Reset cleared the alarm while the jam was still present.");
      });
      schedule(3100, () => runtime.setInput("Reset_PB", false));
      schedule(3300, () => {
        setJam(false);
        runtime.setInput("Photo_Eye", false);
        addLog("info", "Jam physically cleared. The alarm should stay latched.");
      });
      schedule(3900, () => {
        const passed = boolAt(runtime, "Alarm_Stack");
        setObjective("latch", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: alarm stayed latched." : "Alarm dropped with the sensor instead of latching.");
      });
      schedule(4300, () => runtime.setInput("Reset_PB", true));
      schedule(4500, () => runtime.setInput("Reset_PB", false));
      schedule(5100, () => {
        const passed = !boolAt(runtime, "Alarm_Stack") && boolAt(runtime, "Conveyor_Motor");
        setObjective("recover", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: line recovered and restarted." : "Line did not recover after a valid reset.");
      });
      schedule(5600, () => finishGuided(runtime));
    } else {
      schedule(1500, () => {
        drawRef.current = 1;
        setDraw(true);
        addLog("warn", "Downstream draw started. Tank level is falling.");
      });
      schedule(3500, () => {
        drawRef.current = 0;
        setDraw(false);
        addLog("info", "Downstream draw stopped.");
      });
      schedule(4600, () => {
        const passed = stats.current.sawFillLow;
        setObjective("fill-low", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: fill opened below 30%." : "Fill never opened while the level was below 30%.");
      });
      schedule(6800, () => {
        const passed = stats.current.sawCloseHigh && !stats.current.highViolation;
        setObjective("close-high", passed ? "pass" : "fail");
        addLog(passed ? "success" : "error", passed ? "Objective: fill closed above 70%." : "Fill did not close above 70% or overfilled the deadband.");
      });
      schedule(8000, () => {
        drawRef.current = 1;
        setDraw(true);
        addLog("warn", "Second downstream draw. Recovery must repeat.");
      });
      schedule(9300, () => {
        drawRef.current = 0;
        setDraw(false);
      });
      schedule(11800, () => {
        setObjective("no-overflow", stats.current.overflow ? "fail" : "pass");
        setObjective("no-dry-run", stats.current.dry ? "fail" : "pass");
        setObjective("stable", stats.current.fillTransitions <= 12 ? "pass" : "fail");
        setObjective("recover", levelRef.current > 45 ? "pass" : "fail");
        addLog(
          levelRef.current > 45 ? "success" : "warn",
          `Second recovery level: ${levelRef.current.toFixed(1)}%. Fill transitions: ${stats.current.fillTransitions}.`,
        );
      });
      schedule(12400, () => finishGuided(runtime));
    }
  };

  useEffect(() => {
    if (scenario.plant !== "TANK" || !runtime.running) return;
    const interval = window.setInterval(() => {
      const rt = runtime.runtime.current;
      if (!rt) return;
      const fill = boolAt(runtime, "Fill_Valve");
      const drain = boolAt(runtime, "Drain_Pump");
      const delta = (fill ? 2 : 0) - (drain ? 2.5 : 0) - (drawRef.current ? 1.2 : 0);
      const next = clamp(levelRef.current + delta, 0, 100);
      levelRef.current = next;
      setLevel(next);
      rt.setInput("Level_Sensor", next);
      if (next > 95) stats.current.overflow = true;
      if (next < 5) stats.current.dry = true;
      if (fill && next > 72) stats.current.highViolation = true;
      if (next < 30 && fill) stats.current.sawFillLow = true;
      if (next > 70 && !fill) stats.current.sawCloseHigh = true;
      if (fill !== stats.current.lastFill) {
        stats.current.fillTransitions += 1;
        stats.current.lastFill = fill;
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [runtime.running, scenario.plant]);

  const toggleInput = (name: string) => {
    const current = Boolean(runtime.inputs[name] ?? false);
    runtime.setInput(name, !current);
    if (name === "Photo_Eye") setJam(!current);
  };

  const toggleRun = () => {
    if (runtime.running) runtime.pause();
    else runtime.start();
  };

  const plantValues = useMemo(
    () => ({
      ...runtime.values,
      ...(scenario.plant === "TANK" ? { Level_Sensor: level, Tank_Level: level } : {}),
    }),
    [runtime.values, scenario.plant, level],
  );

  const passedCount = Object.values(objectives).filter((status) => status === "pass").length;
  const failedCount = Object.values(objectives).filter((status) => status === "fail").length;
  const related = scenario.relatedProblems
    .map((slug) => getProblemBySlug(slug))
    .filter((problem): problem is NonNullable<typeof problem> => Boolean(problem));

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/scenarios" className="inline-flex items-center gap-1 text-[10px] text-faint hover:text-ink">
          <ArrowLeft className="h-3 w-3" /> Scenario labs
        </Link>
        <span className="h-3 w-px bg-line" />
        <h1 className="text-sm font-semibold text-ink">{scenario.title}</h1>
        <DifficultyBadge difficulty={scenario.difficulty} />
        <span className="font-mono text-[9px] text-faint">{scenario.minutes} min</span>
        {completed ? <Badge tone="emerald" dot>completed</Badge> : null}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {guided ? (
            <Button variant="danger" size="sm" onClick={() => resetScenario()}>
              <Square className="h-3 w-3" /> Stop test
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={beginGuided}>
              <FlaskConical className="h-3.5 w-3.5" /> Run guided test
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={guided}
            onClick={() => {
              ladder.reset(scenario.solution);
              addLog("info", "Reference solution loaded. Run the guided test to verify it.");
              toast({ title: "Reference solution loaded", description: "Study the rungs, then run the guided test.", tone: "info" });
            }}
          >
            <Lightbulb className="h-3.5 w-3.5" /> Solution
          </Button>
          <Button variant="outline" size="sm" onClick={() => resetScenario()}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </div>

      <div className="mt-3 grid min-w-0 gap-2 lg:h-[calc(100vh-150px)] lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        <div className="min-h-0 min-w-0 overflow-y-auto rounded-xl border border-line bg-panel/60 p-4 scrollbar-thin">
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-accent-bright">Brief</p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">{scenario.summary}</p>
          <div className="mt-2 [&_.prose-rungly]:text-[10.5px]">
            <Markdown>{scenario.brief}</Markdown>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Objectives</p>
              <span className="font-mono text-[8px] text-faint">
                {passedCount}/{scenario.objectives.length}
              </span>
            </div>
            <Progress value={(passedCount / scenario.objectives.length) * 100} className="mt-1.5" />
            <div className="mt-2 space-y-1.5">
              {scenario.objectives.map((objective) => {
                const status = objectives[objective.id] ?? "pending";
                return (
                  <div
                    key={objective.id}
                    className={cn(
                      "rounded-lg border p-2",
                      status === "pass"
                        ? "border-accent/25 bg-accent/[0.05]"
                        : status === "fail"
                          ? "border-rose/25 bg-rose/[0.04]"
                          : "border-line bg-surface/40",
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {status === "pass" ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-bright" />
                      ) : status === "fail" ? (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint/60" />
                      )}
                      <div>
                        <p className="text-[10.5px] font-medium text-ink">{objective.label}</p>
                        <p className="mt-0.5 text-[9px] leading-relaxed text-faint">{objective.detail}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Console</p>
            <div className="mt-1.5 max-h-36 overflow-y-auto rounded-lg border border-line bg-[#080c14] p-2 font-mono text-[8px] scrollbar-thin">
              {logs.map((log, index) => (
                <div key={index} className="flex gap-1.5 py-0.5">
                  <span className="text-faint/50">{log.time}</span>
                  <span
                    className={cn(
                      log.level === "success"
                        ? "text-accent-bright"
                        : log.level === "error"
                          ? "text-rose"
                          : log.level === "warn"
                            ? "text-amber"
                            : "text-cyan/70",
                    )}
                  >
                    {log.level === "success" ? "OK " : log.level === "error" ? "ERR" : log.level === "warn" ? "WRN" : "INF"}
                  </span>
                  <span className="text-muted">{log.message}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Related problems</p>
            <div className="mt-2 space-y-1">
              {related.map((problem) => (
                <Link
                  key={problem.slug}
                  href={`/problems/${problem.slug}`}
                  className="flex items-center gap-2 text-[10px] text-muted hover:text-accent-bright"
                >
                  <ChevronRight className="h-3 w-3 text-faint" /> {problem.title}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex min-h-[420px] min-w-0 flex-col">
          {guided ? (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-center rounded-xl bg-bg/40 pt-4 backdrop-blur-[1px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber/30 bg-panel/95 px-3 py-1.5 font-mono text-[9px] text-amber shadow-lift">
                <Timer className="h-3 w-3 animate-pulse" /> guided test running · editing locked
              </span>
            </div>
          ) : null}
          <LadderEditor
            rungs={ladder.rungs}
            tags={tags}
            values={runtime.values}
            nodeStates={runtime.trace?.nodeStates}
            rungStates={runtime.trace?.rungStates}
            onChange={ladder.commit}
            onAddTag={(tag) => setTags((current) => [...current, tag])}
            onUndo={ladder.undo}
            onRedo={ladder.redo}
            canUndo={ladder.canUndo}
            canRedo={ladder.canRedo}
            onRun={toggleRun}
            className={cn("h-full rounded-xl", guided && "pointer-events-none opacity-70")}
          />
        </div>

        <div className="min-h-0 min-w-0 space-y-2 overflow-y-auto scrollbar-thin">
          <PlantVisualizer kind={scenario.plant} values={plantValues} />
          <div className="rounded-xl border border-line bg-panel/60 p-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Plant controls</p>
              <span className={cn("font-mono text-[8px]", runtime.running ? "text-accent-bright" : "text-faint")}>
                {runtime.running ? "RUNNING" : "PAUSED"}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scenario.plant === "CONVEYOR" ? (
                <>
                  <button
                    onClick={() => {
                      setJam((value) => !value);
                      runtime.setInput("Photo_Eye", !jam);
                    }}
                    className={cn(
                      "rounded-md border px-2 py-1 font-mono text-[8.5px] transition",
                      jam ? "border-rose/30 bg-rose/10 text-rose" : "border-line bg-surface text-muted hover:text-ink",
                    )}
                  >
                    {jam ? "Clear jam" : "Inject jam"}
                  </button>
                  <button
                    onClick={() => toggleInput("Reset_PB")}
                    className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[8.5px] text-muted hover:text-ink"
                  >
                    Press Reset
                  </button>
                  <button
                    onClick={() => toggleInput("Run_Cmd")}
                    className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[8.5px] text-muted hover:text-ink"
                  >
                    Toggle Run
                  </button>
                  <button
                    onClick={() => toggleInput("E_Stop_OK")}
                    className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[8.5px] text-muted hover:text-ink"
                  >
                    Toggle E-stop
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    const next = !draw;
                    setDraw(next);
                    drawRef.current = next ? 1 : 0;
                  }}
                  className={cn(
                    "rounded-md border px-2 py-1 font-mono text-[8.5px] transition",
                    draw ? "border-amber/30 bg-amber/10 text-amber" : "border-line bg-surface text-muted hover:text-ink",
                  )}
                >
                  {draw ? "Stop downstream draw" : "Start downstream draw"}
                </button>
              )}
              <button
                onClick={toggleRun}
                disabled={guided}
                className="rounded-md border border-accent/25 bg-accent/10 px-2 py-1 font-mono text-[8.5px] text-accent-bright disabled:opacity-40"
              >
                {runtime.running ? "Pause plant" : "Run plant"}
              </button>
            </div>
            {scenario.plant === "TANK" ? (
              <div className="mt-2 flex items-center justify-between rounded-lg border border-line bg-surface/50 px-2 py-1.5">
                <span className="font-mono text-[9px] text-muted">Tank level</span>
                <span className="font-mono text-[10px] text-ink">{level.toFixed(1)}%</span>
              </div>
            ) : null}
            {runtime.fault ? (
              <p className="mt-2 flex items-center gap-1 font-mono text-[8.5px] text-rose">
                <AlertTriangle className="h-3 w-3" /> {runtime.fault}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-line bg-panel/60 p-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Live tags</p>
            <div className="mt-2 space-y-1">
              {tags
                .filter((tag) => tag.scope === "OUTPUT" || tag.scope === "LOCAL")
                .slice(0, 8)
                .map((tag) => {
                  const value = runtime.values[tag.name];
                  const on = value === true || (typeof value === "number" && value !== 0);
                  return (
                    <div key={tag.name} className="flex items-center gap-2 font-mono text-[9px]">
                      <span className={cn("h-1.5 w-1.5 rounded-full", on ? "bg-accent-bright" : "bg-faint/40")} />
                      <span className="flex-1 truncate text-muted">{tag.name}</span>
                      <span className={cn(on ? "text-accent-bright" : "text-faint")}>
                        {typeof value === "boolean" ? (value ? "TRUE" : "FALSE") : value === undefined ? "—" : Number(value).toFixed(1)}
                      </span>
                    </div>
                  );
                })}
            </div>
            <p className="mt-2 border-t border-line/60 pt-2 text-[8.5px] leading-relaxed text-faint">
              {scenario.plant === "TANK"
                ? "Plant physics: fill +2.0%/100ms, drain −2.5%/100ms, draw −1.2%/100ms."
                : "The photo-eye and reset buttons drive real inputs. The plant reacts to your outputs."}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-panel/60 p-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Guided checkpoints</p>
              <Target className="h-3 w-3 text-faint" />
            </div>
            <div className="mt-2 space-y-1 font-mono text-[8px] text-faint">
              {scenario.plant === "CONVEYOR" ? (
                <>
                  <p>1. fault injection → stop output</p>
                  <p>2. illegal reset → must stay latched</p>
                  <p>3. sensor clear → latch survives</p>
                  <p>4. valid reset → recover and run</p>
                </>
              ) : (
                <>
                  <p>1. draw begins → level falls</p>
                  <p>2. below 30% → fill opens</p>
                  <p>3. above 70% → fill closes</p>
                  <p>4. second draw → recover again</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={resultOpen}
        onClose={() => setResultOpen(false)}
        title={score === 100 ? "Scenario complete" : "Guided test finished"}
        description={
          score === 100
            ? "Every objective passed. This lab is now marked complete."
            : "Some objectives failed. Review the checklist, adjust your logic, and retry."
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResultOpen(false)}>
              Close
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setResultOpen(false);
                beginGuided();
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry test
            </Button>
            {score === 100 ? (
              <Link href="/scenarios" className={buttonStylesPrimary}>
                <Trophy className="h-3.5 w-3.5" /> All labs
              </Link>
            ) : null}
          </div>
        }
      >
        <div className="flex items-center gap-4 rounded-xl border border-line bg-surface/50 p-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-accent/25 bg-accent/[0.06]">
            <span className="font-mono text-lg text-accent-bright">{score}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              {passedCount} of {scenario.objectives.length} objectives passed
            </p>
            <p className="mt-0.5 text-[10px] text-faint">
              {failedCount} failed · +{scenario.reward} XP available
            </p>
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          {scenario.objectives.map((objective) => {
            const status = objectives[objective.id] ?? "pending";
            return (
              <div
                key={objective.id}
                className={cn(
                  "flex items-start gap-2 rounded-lg border p-2.5",
                  status === "pass"
                    ? "border-accent/20 bg-accent/[0.04]"
                    : status === "fail"
                      ? "border-rose/20 bg-rose/[0.03]"
                      : "border-line bg-surface/40",
                )}
              >
                {status === "pass" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-bright" />
                ) : status === "fail" ? (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
                )}
                <div>
                  <p className="text-[11px] font-medium text-ink">{objective.label}</p>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">{objective.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

const buttonStylesPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-accent/40 bg-accent px-4 text-[13px] font-semibold text-white transition hover:bg-accent-bright dark:bg-accent-dim dark:text-white dark:hover:bg-accent dark:hover:text-[#171421]";
