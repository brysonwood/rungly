"use client";

import { useEffect, useRef, useState } from "react";
import { CircleDot, Play, Radio, TerminalSquare } from "lucide-react";
import { getProblemBySlug } from "@/lib/data/problems";
import { PLCRuntime } from "@/lib/plc/runtime";
import type { PLCProgram, ScanTrace, WaveSample } from "@/lib/plc/types";
import { LadderView } from "@/components/ladder/LadderView";
import { Waveform } from "@/components/workspace/Waveform";
import { cn } from "@/lib/utils";

const problem = getProblemBySlug("seal-in-motor-starter")!;
const rungs = problem.solution.LADDER ?? problem.starter.LADDER;

const program: PLCProgram = {
  dialect: "ALLEN_BRADLEY",
  language: "LADDER",
  scanTimeMs: 10,
  tags: problem.tags,
  rungs,
};

const schedule: { at: number; inputs: Record<string, boolean> }[] = [
  { at: 300, inputs: { Start_PB: true } },
  { at: 550, inputs: { Start_PB: false } },
  { at: 2700, inputs: { Stop_PB: true } },
  { at: 2950, inputs: { Stop_PB: false } },
  { at: 4100, inputs: { Start_PB: true } },
  { at: 4350, inputs: { Start_PB: false } },
  { at: 5600, inputs: { Stop_PB: true } },
  { at: 5850, inputs: { Stop_PB: false } },
];

const CYCLE = 6800;
const MAX_SAMPLES = 720;

export function LiveLadderDemo() {
  const runtimeRef = useRef<PLCRuntime | null>(null);
  const scheduleIndex = useRef(0);
  const virtualRef = useRef(0);
  const [values, setValues] = useState<Record<string, boolean | number>>({});
  const [trace, setTrace] = useState<ScanTrace | null>(null);
  const [samples, setSamples] = useState<WaveSample[]>([]);
  const [scanIndex, setScanIndex] = useState(0);
  const [running, setRunning] = useState(true);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    let accumulator = 0;
    if (!runtimeRef.current) {
      runtimeRef.current = new PLCRuntime(program);
    }
    const tick = (now: number) => {
      const elapsed = Math.min(120, now - last);
      last = now;
      accumulator += elapsed;
      let latest: ScanTrace | null = null;
      const fresh: WaveSample[] = [];
      while (accumulator >= 10) {
        accumulator -= 10;
        virtualRef.current += 10;
        while (
          scheduleIndex.current < schedule.length &&
          virtualRef.current >= schedule[scheduleIndex.current].at
        ) {
          const next = schedule[scheduleIndex.current];
          for (const [name, value] of Object.entries(next.inputs)) {
            runtimeRef.current?.setInput(name, value);
          }
          scheduleIndex.current += 1;
        }
        const runtime = runtimeRef.current;
        if (!runtime) break;
        latest = runtime.scan();
        fresh.push({ timeMs: latest.timeMs, values: runtime.flattenValues() });
        if (virtualRef.current >= CYCLE) {
          runtimeRef.current = new PLCRuntime(program);
          scheduleIndex.current = 0;
          virtualRef.current = 0;
          setCycle((value) => value + 1);
          break;
        }
      }
      if (latest) {
        setTrace(latest);
        setValues(latest ? runtimeRef.current?.flattenValues() ?? {} : {});
        setScanIndex(latest.scanIndex);
        setSamples((current) => [...current, ...fresh].slice(-MAX_SAMPLES));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, cycle]);

  const sealed = Boolean(values.Motor_Run);
  const phase = sealed ? "SEALED IN" : values.Start_PB ? "STARTING" : "IDLE";

  return (
    <div className="relative min-w-0">
      <div className="pointer-events-none absolute -inset-6 rounded-[28px] bg-accent/[0.06] blur-3xl" />
      <div className="relative min-w-0 overflow-hidden rounded-2xl border border-lineStrong bg-[#080c14] shadow-[0_40px_120px_-40px_rgba(0,0,0,.95)]">
        <div className="flex items-center gap-2 border-b border-line bg-surface/80 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose/70" />
            <span className="h-2 w-2 rounded-full bg-amber/70" />
            <span className="h-2 w-2 rounded-full bg-accent/70" />
          </div>
          <span className="ml-2 flex min-w-0 items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-0.5 font-mono text-[9px] text-muted">
            <TerminalSquare className="h-3 w-3 shrink-0 text-accent-bright/70" />
            <span className="truncate">seal-in-motor-starter.rsl</span>
          </span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-[8px] text-accent-bright">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-bright" />
            LIVE
          </span>
          <button
            onClick={() => setRunning((value) => !value)}
            className="rounded-md border border-line p-1 text-faint transition hover:text-ink"
            aria-label={running ? "Pause demo" : "Play demo"}
          >
            <Play className={cn("h-3 w-3", running && "opacity-40")} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line/60 px-3 py-1.5 font-mono text-[8px] text-faint">
          <span className="inline-flex items-center gap-1">
            <CircleDot className="h-2.5 w-2.5 text-accent-bright/70" /> scan {scanIndex}
          </span>
          <span>t = {((scanIndex * 10) / 1000).toFixed(2)}s</span>
          <span>10 ms cycle</span>
          <span className="ml-auto inline-flex items-center gap-1 text-accent-bright/80">
            <Radio className="h-2.5 w-2.5" /> {phase}
          </span>
        </div>

        <div className="overflow-x-auto bg-grid p-1.5 scrollbar-thin">
          <LadderView
            rungs={rungs}
            tags={problem.tags}
            values={values}
            nodeStates={trace?.nodeStates}
            rungStates={trace?.rungStates}
            readOnly
            compact
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 border-t border-line/60 p-2">
          {["Start_PB", "Stop_PB", "Motor_Run"].map((name) => {
            const value = Boolean(values[name]);
            return (
              <div
                key={name}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2 py-1.5",
                  value ? "border-accent/30 bg-accent/[0.06]" : "border-line bg-surface/40",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    value ? "bg-accent-bright shadow-[0_0_8px_rgba(52,211,153,.9)]" : "bg-faint/40",
                  )}
                />
                <span className="truncate font-mono text-[8.5px] text-muted">{name}</span>
                <span className={cn("ml-auto font-mono text-[8px]", value ? "text-accent-bright" : "text-faint")}>
                  {value ? "T" : "F"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="border-t border-line/60 p-1.5">
          <Waveform
            samples={samples}
            signals={[
              { name: "Start_PB", kind: "digital", color: "#22D3EE" },
              { name: "Stop_PB", kind: "digital", color: "#FB7185" },
              { name: "Motor_Run", kind: "digital", color: "#34D399" },
            ]}
            durationMs={CYCLE}
            currentTimeMs={scanIndex * 10}
            height={168}
          />
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surface/50 px-3 py-1.5 font-mono text-[8px] text-faint">
          <span>Allen-Bradley Logix · 3 tags · 0 faults</span>
          <span className="text-accent-bright/70">deterministic scan engine</span>
        </div>
      </div>
    </div>
  );
}
