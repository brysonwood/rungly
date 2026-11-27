"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Gauge,
  Monitor,
  Network,
  Power,
  Radio,
  Terminal,
  Wrench,
} from "lucide-react";
import type { Problem } from "@/lib/data/problems";
import type { LadderRung, TestRunResult } from "@/lib/plc/types";
import type { TagDefinition } from "@/lib/plc/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { PlantVisualizer } from "./PlantVisualizer";

function ioAddress(tag: TagDefinition, index: number, automationDirect: boolean): string {
  const analog = tag.dataType !== "BOOL";
  if (automationDirect) {
    if (tag.scope === "INPUT") return analog ? `V${1000 + index}` : `X${index}`;
    if (tag.scope === "OUTPUT") return analog ? `V${2000 + index}` : `Y${index}`;
    return `V${3000 + index}`;
  }
  if (tag.scope === "INPUT") {
    return analog ? `Local:3:I.Ch${index}Data` : `Local:1:I.Data.${index}`;
  }
  if (tag.scope === "OUTPUT") {
    return analog ? `Local:4:O.Ch${index}Data` : `Local:2:O.Data.${index}`;
  }
  return `Tag.${tag.name}`;
}

function displayValue(value: boolean | number | undefined, tag: TagDefinition): string {
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return tag.unit ? `${formatted} ${tag.unit}` : formatted;
}

export function HardwareOverview({
  problem,
  tags,
  values,
  rungs,
  rungStates,
  result,
  running,
  scanIndex,
  currentTimeMs,
  selectedCaseId,
}: {
  problem: Problem;
  tags: TagDefinition[];
  values: Record<string, boolean | number>;
  rungs: LadderRung[];
  rungStates?: Record<string, boolean>;
  result: TestRunResult | null;
  running: boolean;
  scanIndex: number;
  currentTimeMs: number;
  selectedCaseId: string;
}) {
  const inputTags = tags.filter((tag) => tag.scope === "INPUT" && tag.dataType !== "TIMER" && tag.dataType !== "COUNTER");
  const outputTags = tags.filter((tag) => tag.scope === "OUTPUT" && tag.dataType !== "TIMER" && tag.dataType !== "COUNTER");
  const digitalInputs = inputTags.filter((tag) => tag.dataType === "BOOL").length;
  const analogInputs = inputTags.filter((tag) => tag.dataType !== "BOOL").length;
  const digitalOutputs = outputTags.filter((tag) => tag.dataType === "BOOL").length;
  const analogOutputs = outputTags.filter((tag) => tag.dataType !== "BOOL").length;
  const controller = problem.controller ?? "Allen-Bradley CompactLogix 5380";
  const automationDirect = controller.includes("AutomationDirect");
  const failure = result?.cases.flatMap((testCase) => testCase.failures.map((item) => ({ ...item, caseName: testCase.name })))[0];
  const activeCase = result?.cases.find((item) => item.caseId === selectedCaseId);
  const affectedTags = new Set(result?.cases.flatMap((item) => item.failures.map((failureItem) => failureItem.tag)).filter(Boolean));

  return (
    <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
      <div className="min-w-0 space-y-3">
        <div className="overflow-hidden rounded-xl border border-line bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex items-center gap-2">
              <Monitor className="h-3.5 w-3.5 text-accent" />
              <p className="text-[11px] font-semibold text-ink">Hardware overview</p>
              <Badge tone="neutral">{problem.plant === "NONE" ? "bench" : problem.plant.toLowerCase()}</Badge>
            </div>
            <div className="flex items-center gap-2 font-mono text-[8px] text-faint">
              <span className={cn("inline-flex items-center gap-1", running ? "text-accent-bright" : "text-faint")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", running ? "bg-accent-bright" : "bg-faint/50")} />
                {running ? "RUN" : "READY"}
              </span>
              <span>scan {scanIndex}</span>
              <span>{(currentTimeMs / 1000).toFixed(2)}s</span>
            </div>
          </div>

          <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_230px]">
            <div className="min-h-[230px] overflow-hidden rounded-lg border border-line bg-surface">
              {problem.plant === "NONE" ? (
                <div className="flex h-full min-h-[230px] flex-col items-center justify-center p-6 text-center">
                  <Wrench className="h-7 w-7 text-faint" />
                  <p className="mt-2 text-xs font-medium text-ink">Bench test fixture</p>
                  <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-faint">
                    This problem is wired to a bench I/O rack. Use the force panel to drive the inputs
                    and watch the outputs change.
                  </p>
                </div>
              ) : (
                <PlantVisualizer kind={problem.plant} values={values} className="h-full" />
              )}
            </div>

            <div className="rounded-lg border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-faint" />
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold text-ink">{controller}</p>
                  <p className="font-mono text-[8px] text-faint">controller · slot 00</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {[
                  { label: "Power", model: automationDirect ? "P3-01AC" : "1756-PA72", state: "OK", icon: Power },
                  { label: "Digital in", model: automationDirect ? `P3-16ND3 · ${digitalInputs} pt` : `1756-IB16 · ${digitalInputs} pt`, state: digitalInputs ? `${digitalInputs}` : "—", icon: Radio },
                  { label: "Digital out", model: automationDirect ? `P3-08TD1 · ${digitalOutputs} pt` : `1756-OB16 · ${digitalOutputs} pt`, state: digitalOutputs ? `${digitalOutputs}` : "—", icon: Radio },
                  { label: "Analog in", model: automationDirect ? `P3-04AD · ${analogInputs} ch` : `1756-IF8 · ${analogInputs} ch`, state: analogInputs ? `${analogInputs}` : "—", icon: Gauge },
                  { label: "Analog out", model: automationDirect ? `P3-04DA · ${analogOutputs} ch` : `1756-OF8 · ${analogOutputs} ch`, state: analogOutputs ? `${analogOutputs}` : "—", icon: Gauge },
                  { label: "Ethernet", model: automationDirect ? "P3-550 CPU" : "1756-EN2T", state: "LINK", icon: Network },
                ].map((module) => (
                  <div key={module.label} className="flex items-center gap-2 rounded-md border border-line bg-panel px-2 py-1.5">
                    <module.icon className="h-3 w-3 shrink-0 text-faint" />
                    <span className="w-16 text-[9px] text-muted">{module.label}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-[8px] text-faint">{module.model}</span>
                    <span className="font-mono text-[8px] text-accent-bright">{module.state}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-faint" />
              <p className="text-[11px] font-semibold text-ink">I/O wiring</p>
            </div>
            <span className="font-mono text-[8px] text-faint">{inputTags.length} in · {outputTags.length} out</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-line bg-surface/60 font-mono text-[8px] uppercase tracking-wider text-faint">
                  <th className="px-3 py-1.5 font-normal">Address</th>
                  <th className="px-3 py-1.5 font-normal">Tag</th>
                  <th className="px-3 py-1.5 font-normal">Type</th>
                  <th className="px-3 py-1.5 font-normal">Live</th>
                  <th className="px-3 py-1.5 font-normal">Field device</th>
                </tr>
              </thead>
              <tbody>
                {[...inputTags, ...outputTags].map((tag, index) => {
                  const value = values[tag.name];
                  const isAffected = affectedTags.has(tag.name);
                  return (
                    <tr key={tag.name} className={cn("border-b border-line/60 last:border-0", isAffected && "bg-rose/[0.04]")}>
                      <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[8.5px] text-faint">{ioAddress(tag, index, automationDirect)}</td>
                      <td className="px-3 py-1.5 font-mono text-[9px] text-ink">{tag.name}</td>
                      <td className="px-3 py-1.5 font-mono text-[8px] text-faint">{tag.scope} · {tag.dataType}</td>
                      <td className={cn("whitespace-nowrap px-3 py-1.5 font-mono text-[9px]", value ? "text-accent-bright" : "text-muted")}>{displayValue(value, tag)}</td>
                      <td className="max-w-[190px] truncate px-3 py-1.5 text-[9px] text-muted">{tag.description ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        <div className="rounded-xl border border-line bg-panel p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className={cn("h-3.5 w-3.5", failure ? "text-rose" : "text-faint")} />
              <p className="text-[11px] font-semibold text-ink">Where it diverges</p>
            </div>
            {result ? <Badge tone={result.passed ? "emerald" : "rose"}>{result.passed ? "clean" : "fault"}</Badge> : <Badge tone="neutral">not run</Badge>}
          </div>
          {failure ? (
            <div className="mt-3 rounded-lg border border-rose/25 bg-rose/[0.05] p-2.5">
              <p className="font-mono text-[8px] uppercase tracking-wider text-rose">{failure.caseName} · {failure.timeMs} ms</p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink">{failure.message}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[8px]">
                <div className="rounded border border-line bg-panel px-2 py-1.5">
                  <p className="text-faint">expected</p>
                  <p className="mt-0.5 text-accent-bright">{String(failure.expected ?? "—")}</p>
                </div>
                <div className="rounded border border-line bg-panel px-2 py-1.5">
                  <p className="text-faint">actual</p>
                  <p className="mt-0.5 text-rose">{String(failure.actual ?? "—")}</p>
                </div>
              </div>
              {failure.tag ? <p className="mt-2 font-mono text-[8px] text-faint">tag · {failure.tag}</p> : null}
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-line bg-surface/60 p-3">
              <p className="flex items-center gap-1.5 text-[10px] text-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                {result ? "No divergence found in the visible run." : "Run the testbench to locate the first divergence."}
              </p>
              <p className="mt-1.5 text-[9px] leading-relaxed text-faint">
                The grader checks expected outputs scan by scan, so a one-scan overlap or a timer that
                fires early will show up here with the exact case and timestamp.
              </p>
            </div>
          )}
          {activeCase ? (
            <p className="mt-2 font-mono text-[8px] text-faint">
              selected case · {activeCase.name} · {activeCase.passedChecks}/{activeCase.totalChecks} checks
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-line bg-panel p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-3.5 w-3.5 text-faint" />
              <p className="text-[11px] font-semibold text-ink">Execution path</p>
            </div>
            <span className="font-mono text-[8px] text-faint">{rungs.length} rungs</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {rungs.map((rung, index) => {
              const energized = rungStates?.[rung.id] ?? false;
              return (
                <div key={rung.id} className="flex items-start gap-2 rounded-md border border-line bg-surface/50 px-2 py-1.5">
                  <span className="mt-0.5 font-mono text-[8px] text-faint">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[9.5px] text-muted">{rung.comment ?? "Untitled rung"}</p>
                    <p className="mt-0.5 font-mono text-[8px] text-faint">{rung.items.length} instructions</p>
                  </div>
                  <span className={cn("shrink-0 rounded px-1.5 py-0.5 font-mono text-[7.5px]", energized ? "bg-accent/10 text-accent-bright" : "bg-surface text-faint")}>
                    {energized ? "TRUE" : "FALSE"}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center gap-1 text-[9px] text-faint">
            <ArrowRight className="h-3 w-3" />
            Live power flow follows the scan engine, not a separate mock.
          </div>
        </div>
      </div>
    </div>
  );
}
