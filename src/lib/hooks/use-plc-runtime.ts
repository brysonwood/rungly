"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLCRuntime } from "@/lib/plc/runtime";
import type { PLCProgram, ScanTrace, TagDefinition, WaveSample } from "@/lib/plc/types";

export type SandboxSpeed = 1 | 5 | 10;

function inputDefaults(tags: TagDefinition[]): Record<string, boolean | number> {
  const result: Record<string, boolean | number> = {};
  for (const tag of tags) {
    if (tag.scope !== "INPUT") continue;
    if (tag.dataType === "BOOL") result[tag.name] = Boolean(tag.initialValue ?? false);
    else if (["SINT", "INT", "DINT"].includes(tag.dataType)) {
      result[tag.name] = Number(tag.initialValue ?? 0);
    } else if (tag.dataType === "REAL") {
      result[tag.name] = Number(tag.initialValue ?? 0);
    }
  }
  return result;
}

const MAX_LIVE_SAMPLES = 4000;

export function usePlcRuntime(program: PLCProgram) {
  const runtimeRef = useRef<PLCRuntime | null>(null);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<SandboxSpeed>(1);
  const [trace, setTrace] = useState<ScanTrace | null>(null);
  const [values, setValues] = useState<Record<string, boolean | number>>({});
  const [samples, setSamples] = useState<WaveSample[]>([]);
  const [inputs, setInputs] = useState<Record<string, boolean | number>>(() =>
    inputDefaults(program.tags),
  );
  const [runtimeTags, setRuntimeTags] = useState<TagDefinition[]>(program.tags);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fault, setFault] = useState<string | undefined>();

  const defaults = useMemo(() => inputDefaults(program.tags), [program.tags]);

  useEffect(() => {
    runtimeRef.current = null;
    setRunning(false);
    setTrace(null);
    setValues({});
    setSamples([]);
    setInputs(defaults);
    setRuntimeTags(program.tags);
    setWarnings([]);
    setFault(undefined);
  }, [program, defaults]);

  const ensureRuntime = useCallback(() => {
    if (runtimeRef.current) return runtimeRef.current;
    const runtime = new PLCRuntime(program);
    for (const [name, value] of Object.entries(inputs)) {
      runtime.setInput(name, value);
    }
    runtimeRef.current = runtime;
    setRuntimeTags(runtime.tagDefinitions);
    setWarnings(runtime.warnings);
    setFault(runtime.fault);
    setValues(runtime.flattenValues());
    setTrace({
      timeMs: runtime.timeMs,
      scanIndex: runtime.scanIndex,
      nodeStates: {},
      rungStates: {},
      fault: runtime.fault,
    });
    return runtime;
  }, [program, inputs]);

  const lastTrace = useRef<ScanTrace | null>(null);

  const scanOnce = useCallback(() => {
    const runtime = ensureRuntime();
    if (runtime.fault) {
      setFault(runtime.fault);
      setRunning(false);
      return;
    }
    const result = runtime.scan();
    lastTrace.current = result;
    const sample = { timeMs: result.timeMs, values: runtime.flattenValues() };
    setTrace(result);
    setValues(sample.values);
    setRuntimeTags(runtime.tagDefinitions);
    setWarnings([...runtime.warnings]);
    setFault(runtime.fault);
    setSamples((current) => [...current, sample].slice(-MAX_LIVE_SAMPLES));
    if (runtime.fault) setRunning(false);
  }, [ensureRuntime]);

  const start = useCallback(() => {
    const runtime = ensureRuntime();
    if (runtime.compileErrors.length > 0) {
      setFault(`Compilation error: ${runtime.compileErrors[0].message}`);
      return;
    }
    if (runtime.fault) runtime.clearFault();
    setRunning(true);
  }, [ensureRuntime]);

  const pause = useCallback(() => setRunning(false), []);

  const reset = useCallback(() => {
    setRunning(false);
    const runtime = new PLCRuntime(program);
    for (const [name, value] of Object.entries(inputs)) {
      runtime.setInput(name, value);
    }
    runtimeRef.current = runtime;
    lastTrace.current = null;
    setTrace({
      timeMs: 0,
      scanIndex: 0,
      nodeStates: {},
      rungStates: {},
      fault: undefined,
    });
    setValues(runtime.flattenValues());
    setRuntimeTags(runtime.tagDefinitions);
    setWarnings(runtime.warnings);
    setFault(undefined);
    setSamples([]);
  }, [program, inputs]);

  const setInput = useCallback(
    (name: string, value: boolean | number) => {
      setInputs((current) => ({ ...current, [name]: value }));
      const runtime = runtimeRef.current;
      if (runtime) {
        runtime.setInput(name, value);
        setValues(runtime.flattenValues());
      }
    },
    [],
  );

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    let accumulator = 0;
    const tick = (now: number) => {
      const runtime = runtimeRef.current;
      if (!runtime) {
        setRunning(false);
        return;
      }
      const elapsed = Math.min(250, now - last);
      last = now;
      accumulator += elapsed * speed;
      const scanMs = runtime.scanTimeMs;
      let scans = 0;
      const fresh: WaveSample[] = [];
      let latestTrace: ScanTrace | null = null;
      while (accumulator >= scanMs && scans < 200) {
        const result = runtime.scan();
        latestTrace = result;
        accumulator -= scanMs;
        scans += 1;
        if (scans <= 40) {
          fresh.push({ timeMs: result.timeMs, values: runtime.flattenValues() });
        }
        if (runtime.fault) break;
      }
      if (scans > 0) {
        lastTrace.current = latestTrace;
        setTrace(
          latestTrace ?? {
            timeMs: runtime.timeMs,
            scanIndex: runtime.scanIndex,
            nodeStates: {},
            rungStates: {},
          },
        );
        setValues(runtime.flattenValues());
        setRuntimeTags(runtime.tagDefinitions);
        setWarnings([...runtime.warnings]);
        if (fresh.length > 0) {
          setSamples((current) => [...current, ...fresh].slice(-MAX_LIVE_SAMPLES));
        }
      }
      if (runtime.fault) {
        setFault(runtime.fault);
        setRunning(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed]);

  return {
    runtime: runtimeRef,
    running,
    speed,
    setSpeed,
    trace,
    values,
    samples,
    inputs,
    tags: runtimeTags,
    warnings,
    fault,
    compileErrors: runtimeRef.current?.compileErrors ?? [],
    timeMs: trace?.timeMs ?? 0,
    scanIndex: trace?.scanIndex ?? 0,
    start,
    pause,
    reset,
    step: scanOnce,
    setInput,
  };
}
