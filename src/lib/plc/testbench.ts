import { PLCRuntime, ScanFault } from "./runtime";
import type {
  CaseFailure,
  CaseResult,
  PLCProgram,
  TestCase,
  TestRunResult,
  TestStep,
  WaveSample,
} from "./types";

const MAX_SAMPLES = 8000;

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function sameValue(
  expected: boolean | number,
  actual: boolean | number | undefined,
  tolerance: number,
): boolean {
  if (typeof expected === "boolean") {
    if (typeof actual === "boolean") return actual === expected;
    if (typeof actual === "number") return (actual !== 0) === expected;
    return !expected;
  }
  if (typeof actual !== "number") {
    if (typeof actual === "boolean") return (actual ? 1 : 0) === expected;
    return false;
  }
  return Math.abs(actual - expected) <= tolerance;
}

export function runTestCase(program: PLCProgram, test: TestCase): CaseResult {
  const runtime = new PLCRuntime(program);
  const scanMs = Math.max(1, test.scanStepMs ?? program.scanTimeMs ?? 10);
  const steps: TestStep[] = [...test.steps].sort((a, b) => a.atTimeMs - b.atTimeMs);
  const samples: WaveSample[] = [];
  const failures: CaseFailure[] = [];
  let stepIndex = 0;
  let totalChecks = 0;
  let passedChecks = 0;
  let scanCount = 0;
  let totalScanUs = 0;
  let fault: string | undefined;
  const duration = Math.max(scanMs, test.durationMs);

  for (let t = 0; t <= duration; t += scanMs) {
    const dueSteps: TestStep[] = [];
    while (stepIndex < steps.length && steps[stepIndex].atTimeMs <= t) {
      dueSteps.push(steps[stepIndex]);
      stepIndex += 1;
    }
    for (const step of dueSteps) {
      if (step.setInputs) {
        for (const [name, value] of Object.entries(step.setInputs)) {
          runtime.setInput(name, value);
        }
      }
    }

    const scanStart = now();
    runtime.scan();
    totalScanUs += (now() - scanStart) * 1000;
    scanCount += 1;

    if (samples.length < MAX_SAMPLES) {
      samples.push({ timeMs: t, values: runtime.flattenValues() });
    }

    for (const step of dueSteps) {
      if (!step.expectedOutputs) continue;
      for (const [tag, expected] of Object.entries(step.expectedOutputs)) {
        totalChecks += 1;
        const actual = runtime.flattenValues()[tag];
        const tolerance = step.tolerance ?? 0.001;
        if (sameValue(expected, actual, tolerance)) {
          passedChecks += 1;
        } else {
          failures.push({
            timeMs: t,
            tag,
            expected,
            actual,
            message:
              step.assertionMessage ??
              `${tag} expected ${String(expected)} at ${t} ms, received ${String(actual)}.`,
          });
        }
      }
    }

    if (runtime.fault) {
      fault = runtime.fault;
      failures.push({
        timeMs: t,
        message: runtime.fault,
      });
      break;
    }
  }

  return {
    caseId: test.id,
    name: test.name,
    hidden: Boolean(test.isHidden),
    passed: failures.length === 0 && !fault,
    totalChecks,
    passedChecks,
    failures,
    samples,
    scanCount,
    avgScanUs: scanCount > 0 ? totalScanUs / scanCount : 0,
    fault,
  };
}

export function runAllTests(program: PLCProgram, tests: TestCase[]): TestRunResult {
  const probe = new PLCRuntime(program);
  if (probe.compileErrors.length > 0) {
    const message = probe.compileErrors
      .map((error) => `Line ${error.line}:${error.column} — ${error.message}`)
      .join("\n");
    return {
      passed: false,
      compileErrors: probe.compileErrors,
      totalChecks: 0,
      passedChecks: 0,
      totalScans: 0,
      avgScanUs: 0,
      fault: message,
      cases: tests.map((test) => ({
        caseId: test.id,
        name: test.name,
        hidden: Boolean(test.isHidden),
        passed: false,
        totalChecks: 0,
        passedChecks: 0,
        failures: [],
        samples: [],
        scanCount: 0,
        avgScanUs: 0,
        fault: message,
      })),
    };
  }

  const cases = tests.map((test) => runTestCase(program, test));
  const totalChecks = cases.reduce((sum, item) => sum + item.totalChecks, 0);
  const passedChecks = cases.reduce((sum, item) => sum + item.passedChecks, 0);
  const totalScans = cases.reduce((sum, item) => sum + item.scanCount, 0);
  const totalScanUs = cases.reduce((sum, item) => sum + item.avgScanUs * item.scanCount, 0);
  const fault = cases.find((item) => item.fault)?.fault;

  return {
    passed: cases.every((item) => item.passed),
    cases,
    totalChecks,
    passedChecks,
    totalScans,
    avgScanUs: totalScans > 0 ? totalScanUs / totalScans : 0,
    compileErrors: [],
    fault,
  };
}

export function simulateFreeRun(
  program: PLCProgram,
  durationMs: number,
  inputSchedule: TestStep[] = [],
): { samples: WaveSample[]; fault?: string; runtime: PLCRuntime } {
  const runtime = new PLCRuntime(program);
  const scanMs = Math.max(1, program.scanTimeMs || 10);
  const steps = [...inputSchedule].sort((a, b) => a.atTimeMs - b.atTimeMs);
  let index = 0;
  const samples: WaveSample[] = [];
  for (let t = 0; t <= durationMs; t += scanMs) {
    while (index < steps.length && steps[index].atTimeMs <= t) {
      const step = steps[index];
      if (step.setInputs) {
        for (const [name, value] of Object.entries(step.setInputs)) {
          runtime.setInput(name, value);
        }
      }
      index += 1;
    }
    runtime.scan();
    samples.push({ timeMs: t, values: runtime.flattenValues() });
    if (runtime.fault) break;
  }
  return { samples, fault: runtime.fault, runtime };
}

export function executeScanSafe(runtime: PLCRuntime): { fault?: string } {
  try {
    runtime.scan();
    return {};
  } catch (error) {
    return {
      fault:
        error instanceof ScanFault
          ? error.message
          : error instanceof Error
            ? error.message
            : "Unknown fault",
    };
  }
}
