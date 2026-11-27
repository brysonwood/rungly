"use client";

import { useMemo, useState } from "react";
import {
  Blocks,
  CheckCircle2,
  ChevronRight,
  CirclePlay,
  Code2,
  GitBranch,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StepForward,
  Terminal,
  Trash2,
  Workflow,
  XCircle,
} from "lucide-react";
import type { PLCProgram, TestCase, TestRunResult } from "@/lib/plc/types";
import {
  compileFbd,
  compileIl,
  compileSfc,
  FBD_SEAL_IN,
  IL_SEAL_IN,
  SFC_TRAFFIC,
  type FbdBlock,
  type FbdOperator,
  type SfcProgram,
  type SfcStep,
} from "@/lib/plc/languages";
import { runAllTests } from "@/lib/plc/testbench";
import { tagDef } from "@/lib/data/builders";
import { usePlcRuntime } from "@/lib/hooks/use-plc-runtime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Waveform } from "@/components/workspace/Waveform";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

type LanguageTab = "FBD" | "SFC" | "IL";

const sealInTags = [
  tagDef("Start_PB", "BOOL", "INPUT", { description: "Momentary start pushbutton." }),
  tagDef("Stop_PB", "BOOL", "INPUT", { description: "Normally closed stop circuit; TRUE = stop." }),
  tagDef("Motor_Run", "BOOL", "OUTPUT", { description: "Motor starter coil." }),
];

const trafficTags = [
  tagDef("Red", "BOOL", "OUTPUT"),
  tagDef("Green", "BOOL", "OUTPUT"),
  tagDef("Yellow", "BOOL", "OUTPUT"),
  tagDef("SFC_State", "INT", "LOCAL"),
  tagDef("SFC_Preset", "INT", "LOCAL"),
  tagDef("SFC_LastState", "INT", "LOCAL"),
  tagDef("SFC_Timer", "TIMER", "LOCAL"),
];

const sealInTest: TestCase = {
  id: "lang-seal-in",
  name: "Seal in and stop",
  durationMs: 900,
  steps: [
    { atTimeMs: 100, setInputs: { Start_PB: true }, expectedOutputs: { Motor_Run: true }, assertionMessage: "Start must latch the motor." },
    { atTimeMs: 300, setInputs: { Start_PB: false }, expectedOutputs: { Motor_Run: true }, assertionMessage: "The motor must hold after Start is released." },
    { atTimeMs: 500, setInputs: { Stop_PB: true }, expectedOutputs: { Motor_Run: false }, assertionMessage: "Stop must break the seal." },
    { atTimeMs: 700, setInputs: { Stop_PB: false }, expectedOutputs: { Motor_Run: false }, assertionMessage: "Releasing Stop must not restart the motor." },
  ],
};

const sfcTest: TestCase = {
  id: "sfc-traffic",
  name: "SFC traffic sequence",
  durationMs: 3400,
  steps: [
    { atTimeMs: 100, expectedOutputs: { Red: true, Green: false, Yellow: false } },
    { atTimeMs: 1300, expectedOutputs: { Red: false, Green: true, Yellow: false } },
    { atTimeMs: 2200, expectedOutputs: { Red: false, Green: false, Yellow: true } },
    { atTimeMs: 3000, expectedOutputs: { Red: true, Green: false, Yellow: false } },
  ],
};

const FBD_OPERATORS: FbdOperator[] = ["AND", "OR", "NOT", "GT", "LT", "ADD", "SUB", "MUL", "DIV", "MOVE"];

export function LanguageLab() {
  const { toast } = useToast();
  const [tab, setTab] = useState<LanguageTab>("FBD");
  const [fbdBlocks, setFbdBlocks] = useState<FbdBlock[]>(FBD_SEAL_IN);
  const [sfc, setSfc] = useState<SfcProgram>(SFC_TRAFFIC);
  const [ilSource, setIlSource] = useState(IL_SEAL_IN);
  const [result, setResult] = useState<TestRunResult | null>(null);

  const il = useMemo(() => compileIl(ilSource), [ilSource]);
  const code = useMemo(() => {
    if (tab === "FBD") return compileFbd(fbdBlocks);
    if (tab === "SFC") return compileSfc(sfc);
    return il.code;
  }, [tab, fbdBlocks, sfc, il.code]);

  const tags = tab === "SFC" ? trafficTags : sealInTags;
  const program = useMemo<PLCProgram>(
    () => ({
      dialect: "ALLEN_BRADLEY",
      language: "STRUCTURED_TEXT",
      scanTimeMs: 10,
      tags,
      stCode: code,
    }),
    [tags, code],
  );
  const runtime = usePlcRuntime(program);
  const activeState = Number(runtime.values.SFC_State ?? 0);

  const runChecks = () => {
    const test = tab === "SFC" ? sfcTest : sealInTest;
    const next = runAllTests(program, [test]);
    setResult(next);
    toast({
      title: next.passed ? "Language check passed" : "Language check failed",
      description: next.passed
        ? `${next.passedChecks}/${next.totalChecks} assertions passed.`
        : `${next.cases.flatMap((item) => item.failures).length} assertion(s) failed.`,
      tone: next.passed ? "success" : "error",
    });
  };

  const updateBlock = (id: string, patch: Partial<FbdBlock>) => {
    setFbdBlocks((current) => current.map((block) => (block.id === id ? { ...block, ...patch } : block)));
    setResult(null);
  };

  const updateStep = (id: string, patch: Partial<SfcStep>) => {
    setSfc((current) => ({
      ...current,
      steps: current.steps.map((step) => (step.id === id ? { ...step, ...patch } : step)),
    }));
    setResult(null);
  };

  const addBlock = () => {
    setFbdBlocks((current) => [
      ...current,
      { id: `fbd-${Date.now()}`, op: "AND", inputs: ["", ""], output: "New_Output", label: "New block" },
    ]);
    setResult(null);
  };

  const addStep = () => {
    const id = `step-${Date.now()}`;
    setSfc((current) => ({
      ...current,
      steps: [
        ...current.steps,
        {
          id,
          name: "New step",
          actions: [],
          presetMs: 1000,
          transition: "SFC_Timer.DN",
          next: current.steps[0]?.id ?? id,
        },
      ],
    }));
    setResult(null);
  };

  const activeStep = sfc.steps[activeState];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">PLC languages</p>
          <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">One engine. Five languages.</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
            Ladder and Structured Text are in the problem workspace. This lab runs Function Block
            Diagram, Sequential Function Chart, and Instruction List through the same deterministic
            scan engine and grading testbench.
          </p>
          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
            3 interactive languages · shared tags · shared scan engine · verified examples
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => runtime.running ? runtime.pause() : runtime.start()}>
            {runtime.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {runtime.running ? "Pause" : "Run"}
          </Button>
          <Button variant="outline" size="sm" onClick={runtime.step} disabled={runtime.running}>
            <StepForward className="h-3.5 w-3.5" /> Step
          </Button>
          <Button variant="outline" size="sm" onClick={runtime.reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="primary" size="sm" onClick={runChecks}>
            <CirclePlay className="h-3.5 w-3.5" /> Run checks
          </Button>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-panel px-2 py-1.5 no-scrollbar">
        {([
          ["FBD", "Function Block Diagram", Blocks],
          ["SFC", "Sequential Function Chart", Workflow],
          ["IL", "Instruction List", Terminal],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              setResult(null);
            }}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[11px] font-medium transition",
              tab === id ? "bg-surface text-ink" : "text-faint hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 pr-2 font-mono text-[8px] text-faint sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> scan {runtime.scanIndex} · {(runtime.timeMs / 1000).toFixed(2)}s
        </span>
      </div>

      <div className="mt-3 grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
        <div className="min-w-0 rounded-xl border border-line bg-panel p-4">
          {tab === "FBD" ? (
            <FbdEditor blocks={fbdBlocks} onChange={updateBlock} onAdd={addBlock} onDelete={(id) => { setFbdBlocks((current) => current.filter((block) => block.id !== id)); setResult(null); }} />
          ) : null}
          {tab === "SFC" ? (
            <SfcEditor program={sfc} activeState={activeState} onChange={updateStep} onAdd={addStep} onDelete={(id) => { setSfc((current) => ({ ...current, steps: current.steps.filter((step) => step.id !== id) })); setResult(null); }} />
          ) : null}
          {tab === "IL" ? (
            <IlEditor value={ilSource} onChange={(value) => { setIlSource(value); setResult(null); }} errors={il.errors} />
          ) : null}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-accent" />
                <p className="text-[11px] font-semibold text-ink">Compiled to Structured Text</p>
              </div>
              <Badge tone="neutral">shared runtime</Badge>
            </div>
            <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-line bg-surface p-3 font-mono text-[9.5px] leading-relaxed text-muted scrollbar-thin">
              {code || "// Add a block or statement to generate code."}
            </pre>
            {tab === "SFC" && activeStep ? (
              <p className="mt-2 font-mono text-[8.5px] text-faint">
                active step · {activeStep.name} · preset {activeStep.presetMs} ms
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-ink">Live values</p>
              <span className="font-mono text-[8px] text-faint">deterministic 10 ms scan</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {tags
                .filter((tag) => tag.dataType === "BOOL")
                .map((tag) => {
                  const value = Boolean(runtime.values[tag.name]);
                  const writable = tag.scope === "INPUT";
                  return (
                    <button
                      key={tag.name}
                      onClick={() => writable && runtime.setInput(tag.name, !value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left font-mono text-[9px]",
                        value ? "border-accent/30 bg-accent/5 text-accent-bright" : "border-line bg-surface text-faint",
                        writable ? "hover:border-lineStrong" : "cursor-default",
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", value ? "bg-accent-bright" : "bg-faint/50")} />
                      <span className="min-w-0 flex-1 truncate">{tag.name}</span>
                      <span>{value ? "T" : "F"}</span>
                    </button>
                  );
                })}
            </div>
            <div className="mt-3">
              <Waveform
                samples={runtime.samples}
                signals={tags
                  .filter((tag) => tag.dataType === "BOOL")
                  .slice(0, 4)
                  .map((tag, index) => ({
                    name: tag.name,
                    kind: "digital" as const,
                    color: ["rgb(var(--accent))", "rgb(var(--cyan))", "rgb(var(--amber))", "rgb(var(--violet))"][index],
                  }))}
                durationMs={tab === "SFC" ? 3400 : 900}
                currentTimeMs={runtime.timeMs}
                height={150}
              />
            </div>
          </div>

          <div className={cn("rounded-xl border p-4", result ? (result.passed ? "border-accent/30 bg-accent/[0.04]" : "border-rose/30 bg-rose/[0.04]") : "border-line bg-panel")}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {result ? result.passed ? <CheckCircle2 className="h-4 w-4 text-accent" /> : <XCircle className="h-4 w-4 text-rose" /> : <GitBranch className="h-4 w-4 text-faint" />}
                <p className="text-[11px] font-semibold text-ink">Language check</p>
              </div>
              {result ? <Badge tone={result.passed ? "emerald" : "rose"}>{result.passed ? "accepted" : "failed"}</Badge> : <Badge tone="neutral">not run</Badge>}
            </div>
            {result ? (
              <div className="mt-2 space-y-1">
                <p className="font-mono text-[8.5px] text-faint">
                  {result.passedChecks}/{result.totalChecks} assertions · {result.totalScans} scans
                </p>
                {result.cases.flatMap((item) => item.failures).slice(0, 3).map((failure, index) => (
                  <p key={index} className="font-mono text-[9px] text-rose">
                    {failure.timeMs} ms · {failure.message}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
                Run the same assertion testbench used by the problem workspace. FBD/IL check the
                seal-in behavior; SFC checks the traffic light phase sequence.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-[10px] text-muted">
        <span className="inline-flex items-center gap-2">
          <ChevronRight className="h-3.5 w-3.5 text-accent" />
          Every language compiles into the same tag database, scan loop, waveform, and grader.
        </span>
        <span className="font-mono text-[9px] text-faint">FBD · SFC · IL · LD · ST</span>
      </div>
    </div>
  );
}

function FbdEditor({
  blocks,
  onChange,
  onAdd,
  onDelete,
}: {
  blocks: FbdBlock[];
  onChange: (id: string, patch: Partial<FbdBlock>) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">Function Block Diagram</p>
          <p className="mt-0.5 text-[10px] text-faint">Signal flow from left to right. Edit a block, then run the scan.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" /> Block
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        {blocks.map((block, index) => (
          <div key={block.id} className="rounded-lg border border-line bg-surface p-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[8px] text-faint">{String(index + 1).padStart(2, "0")}</span>
              <select
                value={block.op}
                onChange={(event) => onChange(block.id, { op: event.target.value as FbdOperator })}
                className="h-7 rounded border border-line bg-panel px-1.5 font-mono text-[9px] text-ink outline-none focus:border-accent/60"
              >
                {FBD_OPERATORS.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              <span className="font-mono text-[8px] text-faint">→</span>
              <input
                value={block.output}
                onChange={(event) => onChange(block.id, { output: event.target.value })}
                className="h-7 min-w-0 flex-1 rounded border border-line bg-panel px-2 font-mono text-[9px] text-accent-bright outline-none focus:border-accent/60"
              />
              <button onClick={() => onDelete(block.id)} className="rounded p-1 text-faint hover:bg-rose/10 hover:text-rose" aria-label="Delete block">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-6">
              {(block.op === "NOT" || block.op === "MOVE" ? [0] : [0, 1]).map((inputIndex) => (
                <input
                  key={inputIndex}
                  value={block.inputs[inputIndex] ?? ""}
                  onChange={(event) => {
                    const inputs = [...block.inputs];
                    inputs[inputIndex] = event.target.value;
                    onChange(block.id, { inputs });
                  }}
                  placeholder={inputIndex === 0 ? "input A" : "input B"}
                  className="h-6 w-32 rounded border border-line bg-panel px-1.5 font-mono text-[8.5px] text-muted outline-none focus:border-accent/60"
                />
              ))}
              <span className="font-mono text-[8px] text-faint">{block.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SfcEditor({
  program,
  activeState,
  onChange,
  onAdd,
  onDelete,
}: {
  program: SfcProgram;
  activeState: number;
  onChange: (id: string, patch: Partial<SfcStep>) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">Sequential Function Chart</p>
          <p className="mt-0.5 text-[10px] text-faint">Steps, actions, and transitions. The active step is highlighted live.</p>
        </div>
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" /> Step
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        {program.steps.map((step, index) => (
          <div
            key={step.id}
            className={cn(
              "rounded-lg border p-3 transition",
              activeState === index ? "border-accent/50 bg-accent/[0.05]" : "border-line bg-surface",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("flex h-6 w-6 items-center justify-center rounded border font-mono text-[8px]", activeState === index ? "border-accent bg-accent/10 text-accent-bright" : "border-line text-faint")}>
                {index + 1}
              </span>
              <input
                value={step.name}
                onChange={(event) => onChange(step.id, { name: event.target.value })}
                className="h-7 min-w-0 flex-1 rounded border border-line bg-panel px-2 text-[10px] font-medium text-ink outline-none focus:border-accent/60"
              />
              <label className="flex items-center gap-1 font-mono text-[8px] text-faint">
                preset
                <input
                  type="number"
                  value={step.presetMs}
                  onChange={(event) => onChange(step.id, { presetMs: Math.max(10, Number(event.target.value)) })}
                  className="h-7 w-20 rounded border border-line bg-panel px-1.5 font-mono text-[8.5px] text-ink outline-none focus:border-accent/60"
                />
                ms
              </label>
              <button onClick={() => onDelete(step.id)} className="rounded p-1 text-faint hover:bg-rose/10 hover:text-rose" aria-label="Delete step">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-8">
              {step.actions.length ? step.actions.map((action) => (
                <span key={action.tag} className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[8px] text-muted">
                  {action.tag} := {String(action.value)}
                </span>
              )) : <span className="font-mono text-[8px] text-faint">no actions</span>}
              <span className="ml-auto font-mono text-[8px] text-faint">
                {step.transition} → {program.steps.find((item) => item.id === step.next)?.name ?? "end"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function IlEditor({
  value,
  onChange,
  errors,
}: {
  value: string;
  onChange: (value: string) => void;
  errors: { line: number; column: number; message: string }[];
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-ink">Instruction List</p>
      <p className="mt-0.5 text-[10px] text-faint">Accumulator-style mnemonics. Supported: LD, LDN, AND, ANDN, OR, ORN, ST, OUT.</p>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={12}
        spellCheck={false}
        className="mt-3 w-full resize-y rounded-lg border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-ink outline-none focus:border-accent/60"
      />
      {errors.length ? (
        <div className="mt-2 space-y-1 rounded-lg border border-rose/25 bg-rose/[0.05] p-2">
          {errors.map((error, index) => (
            <p key={index} className="font-mono text-[9px] text-rose">
              line {error.line}:{error.column} — {error.message}
            </p>
          ))}
        </div>
      ) : (
        <p className="mt-2 font-mono text-[8.5px] text-accent-bright">compiles cleanly</p>
      )}
    </div>
  );
}
