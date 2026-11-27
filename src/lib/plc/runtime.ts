import { getInstruction } from "./instructions";
import { collectOperandTags } from "./neutral";
import { compileSt, executeSt, StRuntimeError, type StCallArg, type StContext, type StProgram, type StValue } from "./st";
import type {
  CompileError,
  CounterValue,
  LadderItem,
  LadderRung,
  PLCProgram,
  ScanTrace,
  TagDefinition,
  TagValue,
  TimerValue,
} from "./types";

const MAX_OPERATIONS_PER_SCAN = 200_000;

export class ScanFault extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScanFault";
  }
}

function defaultForType(dataType: TagDefinition["dataType"], initial?: boolean | number): TagValue {
  switch (dataType) {
    case "BOOL":
      return Boolean(initial ?? false);
    case "REAL":
      return Number(initial ?? 0);
    case "SINT":
    case "INT":
    case "DINT":
    case "CONTROL":
      return Math.trunc(Number(initial ?? 0));
    case "TIMER":
      return {
        PRE: Number(initial ?? 0),
        ACC: 0,
        EN: false,
        TT: false,
        DN: false,
      } satisfies TimerValue;
    case "COUNTER":
      return {
        PRE: Number(initial ?? 0),
        ACC: 0,
        CU: false,
        CD: false,
        DN: false,
        OV: false,
        UN: false,
      } satisfies CounterValue;
    default:
      return 0;
  }
}

function isTimer(value: TagValue): value is TimerValue {
  return typeof value === "object" && "ACC" in value && "TT" in value;
}

function isCounter(value: TagValue): value is CounterValue {
  return typeof value === "object" && "CU" in value && "CD" in value;
}

function truthy(value: TagValue | undefined): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return false;
}

function numeric(value: TagValue | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value && typeof value === "object" && "ACC" in value) return value.ACC;
  return 0;
}

interface Reference {
  base: string;
  prop?: string;
}

export class PLCRuntime {
  readonly program: PLCProgram;
  readonly warnings: string[] = [];
  readonly compileErrors: CompileError[] = [];
  readonly scanTimeMs: number;

  private tags = new Map<string, TagDefinition>();
  private values = new Map<string, TagValue>();
  private edges = new Map<string, boolean>();
  private stProgram?: StProgram;
  private warned = new Set<string>();
  private ops = 0;
  private firstScan = true;
  private scanIndexValue = 0;
  private nowMs = 0;
  private faultMessage?: string;

  constructor(program: PLCProgram) {
    this.program = program;
    this.scanTimeMs = Math.max(1, program.scanTimeMs || 10);
    for (const tag of program.tags) {
      this.addTag(tag, false);
    }
    if (!this.tags.has("S:FS")) {
      this.addTag(
        {
          name: "S:FS",
          dataType: "BOOL",
          scope: "SYSTEM",
          description: "First-scan bit. TRUE for exactly one scan after startup.",
          readOnly: true,
        },
        false,
      );
    }
    if (program.language === "STRUCTURED_TEXT") {
      const compiled = compileSt(program.stCode ?? "");
      this.compileErrors = compiled.errors;
      this.stProgram = compiled.program;
    }
    if (program.language === "LADDER") {
      for (const rung of program.rungs ?? []) {
        for (const operand of collectOperandTags(rung.items)) {
          this.ensureReferencedTag(operand, rung.items);
        }
      }
    }
  }

  get timeMs(): number {
    return this.nowMs;
  }

  get scanIndex(): number {
    return this.scanIndexValue;
  }

  get fault(): string | undefined {
    return this.faultMessage;
  }

  get tagDefinitions(): TagDefinition[] {
    return Array.from(this.tags.values());
  }

  canRun(): boolean {
    return this.compileErrors.length === 0;
  }

  addTag(tag: TagDefinition, warnOnDuplicate = true): boolean {
    if (this.tags.has(tag.name)) {
      if (warnOnDuplicate) this.warn(`Tag "${tag.name}" already exists.`);
      return false;
    }
    this.tags.set(tag.name, tag);
    this.values.set(tag.name, defaultForType(tag.dataType, tag.initialValue));
    return true;
  }

  removeTag(name: string): boolean {
    const def = this.tags.get(name);
    if (!def || def.scope === "SYSTEM" || def.scope === "INPUT" || def.readOnly) return false;
    this.tags.delete(name);
    this.values.delete(name);
    return true;
  }

  reset(): void {
    this.values.clear();
    for (const tag of this.tags.values()) {
      this.values.set(tag.name, defaultForType(tag.dataType, tag.initialValue));
    }
    this.edges.clear();
    this.ops = 0;
    this.firstScan = true;
    this.scanIndexValue = 0;
    this.values.set("S:FS", false);
    this.nowMs = 0;
    this.faultMessage = undefined;
  }

  clearFault(): void {
    this.faultMessage = undefined;
  }

  getTagValue(name: string): TagValue | undefined {
    const ref = this.reference(name);
    if (ref) {
      const value = this.values.get(ref.base);
      if (!ref.prop || value === undefined) return value;
      if (typeof value === "object" && ref.prop in value) {
        return (value as unknown as Record<string, TagValue>)[ref.prop];
      }
    }
    return this.values.get(name);
  }

  setInput(name: string, value: boolean | number): void {
    const def = this.tags.get(name);
    if (!def) {
      this.addTag({
        name,
        dataType: typeof value === "boolean" ? "BOOL" : "DINT",
        scope: "INPUT",
        initialValue: value,
        description: "Input created by the testbench.",
      });
      return;
    }
    if (def.dataType === "BOOL") {
      this.values.set(name, Boolean(value));
      return;
    }
    if (def.dataType === "TIMER" || def.dataType === "COUNTER") return;
    this.values.set(name, Number(value));
  }

  readNumber(name: string): number {
    const ref = this.reference(name);
    if (!ref) {
      const literal = Number(name);
      if (Number.isFinite(literal)) return literal;
      this.ensureImplicitTag(name, "DINT");
      return 0;
    }
    return numeric(this.getTagValue(name));
  }

  readBool(name: string): boolean {
    const ref = this.reference(name);
    if (!ref) {
      if (name === "TRUE") return true;
      if (name === "FALSE" || name === "") return false;
      this.ensureImplicitTag(name, "BOOL");
      return false;
    }
    return truthy(this.getTagValue(name));
  }

  writeValue(name: string, value: TagValue): void {
    if (!name) return;
    const ref = this.reference(name);
    if (!ref) {
      if (typeof value === "boolean") {
        this.ensureImplicitTag(name, "BOOL");
      } else if (typeof value === "number") {
        this.ensureImplicitTag(name, Number.isInteger(value) ? "DINT" : "REAL");
      } else {
        this.warn(`Cannot write a structured value to undeclared tag "${name}".`);
        return;
      }
      this.values.set(name, value);
      return;
    }

    if (ref.prop) {
      const base = this.values.get(ref.base);
      if (base && typeof base === "object") {
        const record = base as unknown as Record<string, boolean | number>;
        if (ref.prop in record) {
          record[ref.prop] = typeof record[ref.prop] === "boolean" ? Boolean(value) : numeric(value);
          return;
        }
      }
      this.warn(`Tag property "${name}" does not exist.`);
      return;
    }

    const def = this.tags.get(ref.base);
    if (!def) return;
    if (def.dataType === "TIMER" || def.dataType === "COUNTER") {
      this.warn(`Cannot assign directly to structured tag "${ref.base}". Assign a field such as ${ref.base}.PRE.`);
      return;
    }
    if (def.dataType === "BOOL") {
      this.values.set(ref.base, typeof value === "boolean" ? value : numeric(value) !== 0);
      return;
    }
    this.values.set(ref.base, numeric(value));
  }

  flattenValues(): Record<string, boolean | number> {
    const result: Record<string, boolean | number> = {};
    for (const [name, value] of this.values.entries()) {
      if (typeof value === "boolean" || typeof value === "number") {
        result[name] = value;
      } else if (isTimer(value)) {
        result[`${name}.ACC`] = value.ACC;
        result[`${name}.PRE`] = value.PRE;
        result[`${name}.EN`] = value.EN;
        result[`${name}.TT`] = value.TT;
        result[`${name}.DN`] = value.DN;
      } else if (isCounter(value)) {
        result[`${name}.ACC`] = value.ACC;
        result[`${name}.PRE`] = value.PRE;
        result[`${name}.DN`] = value.DN;
        result[`${name}.OV`] = value.OV;
        result[`${name}.UN`] = value.UN;
      }
    }
    return result;
  }

  scan(): ScanTrace {
    const trace: ScanTrace = {
      timeMs: this.nowMs,
      scanIndex: this.scanIndexValue,
      nodeStates: {},
      rungStates: {},
      fault: this.faultMessage,
    };
    if (this.faultMessage) return trace;

    const isFirstScan = this.firstScan;
    this.values.set("S:FS", isFirstScan);
    this.ops = 0;

    try {
      if (this.program.language === "STRUCTURED_TEXT") {
        if (this.compileErrors.length > 0) {
          throw new ScanFault(`Compilation error: ${this.compileErrors[0].message}`);
        }
        if (!this.stProgram) throw new ScanFault("No Structured Text program was compiled.");
        executeSt(this.stProgram, this.stContext());
      } else {
        for (const rung of this.program.rungs ?? []) {
          this.evaluateRung(rung, trace);
        }
      }
    } catch (error) {
      if (error instanceof ScanFault) {
        this.faultMessage = error.message;
      } else if (error instanceof StRuntimeError) {
        this.faultMessage = `${error.message}${error.line ? ` (line ${error.line})` : ""}`;
      } else {
        this.faultMessage = error instanceof Error ? error.message : "Unknown runtime fault";
      }
      trace.fault = this.faultMessage;
    }

    this.firstScan = false;
    this.values.set("S:FS", false);
    this.scanIndexValue += 1;
    this.nowMs += this.scanTimeMs;
    return trace;
  }

  private stContext(): StContext {
    return {
      read: (name: string): StValue => {
        const ref = this.reference(name);
        if (!ref) {
          this.ensureImplicitTag(name, "DINT");
          return 0;
        }
        const value = this.getTagValue(name);
        if (typeof value === "boolean" || typeof value === "number") return value;
        return 0;
      },
      write: (name: string, value: StValue): void => {
        this.writeValue(name, value);
      },
      callBlock: (opcode: string, args: StCallArg[], callId: string): void => {
        this.executeStBlock(opcode, args, callId);
      },
      consumeOp: (count = 1): void => {
        this.ops += count;
        if (this.ops > MAX_OPERATIONS_PER_SCAN) {
          throw new StRuntimeError(
            "Scan watchdog: operation limit exceeded. Check for an infinite loop.",
          );
        }
      },
    };
  }

  private executeStBlock(opcode: string, args: StCallArg[], callId: string): void {
    const code = opcode.toUpperCase();
    const timerName = args[0]?.ref;
    const preset = numeric(args[1]?.value ?? 0);
    const input = args.length > 2 ? truthy(args[2]?.value) : true;
    switch (code) {
      case "TON":
        this.updateTon(callId, timerName, preset, input);
        return;
      case "TOF":
        this.updateTof(callId, timerName, preset, input);
        return;
      case "RTO":
        this.updateRto(callId, timerName, preset, input);
        return;
      case "TONR": {
        const reset = args.length > 3 ? truthy(args[3]?.value) : false;
        if (reset) this.resetTag(timerName);
        else this.updateRto(callId, timerName, preset, input);
        return;
      }
      case "CTU": {
        this.updateCtu(callId, args[0]?.ref, preset, input);
        return;
      }
      case "CTD": {
        this.updateCtd(callId, args[0]?.ref, preset, input);
        return;
      }
      case "RES":
        this.resetTag(args[0]?.ref);
        return;
      case "SCP": {
        const destination = args[5]?.ref;
        if (!destination) throw new StRuntimeError("SCP requires a destination tag.");
        const raw = numeric(args[0]?.value ?? 0);
        const inMin = numeric(args[1]?.value ?? 0);
        const inMax = numeric(args[2]?.value ?? 100);
        const outMin = numeric(args[3]?.value ?? 0);
        const outMax = numeric(args[4]?.value ?? 100);
        this.writeValue(destination, this.scale(raw, inMin, inMax, outMin, outMax));
        return;
      }
      case "MOV":
        if (args[1]?.ref) this.writeValue(args[1].ref, args[0]?.value ?? 0);
        return;
      default:
        throw new StRuntimeError(`Unknown Structured Text block "${opcode}".`);
    }
  }

  private evaluateRung(rung: LadderRung, trace: ScanTrace): void {
    const power = this.evaluateItems(rung.items, true, trace, rung.id);
    if (power) trace.rungStates[rung.id] = true;
  }

  private evaluateItems(
    items: LadderItem[],
    powerIn: boolean,
    trace: ScanTrace,
    rungId: string,
  ): boolean {
    let power = powerIn;
    for (const item of items) {
      if (item.type === "branch") {
        let branchPower = false;
        for (const path of item.paths) {
          const pathPower = this.evaluateItems(path, power, trace, rungId);
          if (pathPower) branchPower = true;
        }
        trace.nodeStates[item.id] = branchPower;
        if (branchPower) trace.rungStates[rungId] = true;
        power = branchPower;
        continue;
      }
      const out = this.evaluateInstruction(
        item.opcode,
        item.operands,
        item.id,
        power,
        trace,
        rungId,
      );
      power = out;
    }
    return power;
  }

  private evaluateInstruction(
    opcode: string,
    operands: string[],
    nodeId: string,
    powerIn: boolean,
    trace: ScanTrace,
    rungId: string,
  ): boolean {
    const spec = getInstruction(opcode);
    if (!spec) {
      this.warnOnce(`unknown:${opcode}`, `Unknown instruction "${opcode}" was ignored.`);
      trace.nodeStates[nodeId] = false;
      return false;
    }
    if (spec.role === "condition") {
      const passes = this.evaluateCondition(spec.opcode, operands, nodeId);
      const active = powerIn && passes;
      trace.nodeStates[nodeId] = active;
      if (active) trace.rungStates[rungId] = true;
      return active;
    }

    trace.nodeStates[nodeId] = powerIn;
    if (powerIn) trace.rungStates[rungId] = true;
    this.executeOutput(spec.opcode, operands, nodeId, powerIn);
    if (spec.opcode === "NOP") return powerIn;
    if (spec.opcode === "AFI") return false;
    return false;
  }

  private evaluateCondition(opcode: string, operands: string[], nodeId: string): boolean {
    switch (opcode) {
      case "XIC":
        return this.readBool(operands[0] ?? "");
      case "XIO":
        return !this.readBool(operands[0] ?? "");
      case "OSR": {
        const current = this.readBool(operands[0] ?? "");
        const key = `osr:${nodeId}`;
        const previous = this.edges.get(key) ?? false;
        this.edges.set(key, current);
        return current && !previous;
      }
      case "EQU":
        return this.readNumber(operands[0] ?? "") === this.readNumber(operands[1] ?? "");
      case "NEQ":
        return this.readNumber(operands[0] ?? "") !== this.readNumber(operands[1] ?? "");
      case "LES":
        return this.readNumber(operands[0] ?? "") < this.readNumber(operands[1] ?? "");
      case "LEQ":
        return this.readNumber(operands[0] ?? "") <= this.readNumber(operands[1] ?? "");
      case "GRT":
        return this.readNumber(operands[0] ?? "") > this.readNumber(operands[1] ?? "");
      case "GEQ":
        return this.readNumber(operands[0] ?? "") >= this.readNumber(operands[1] ?? "");
      case "LIM": {
        const low = this.readNumber(operands[0] ?? "");
        const test = this.readNumber(operands[1] ?? "");
        const high = this.readNumber(operands[2] ?? "");
        return test >= low && test <= high;
      }
      default:
        return false;
    }
  }

  private executeOutput(
    opcode: string,
    operands: string[],
    nodeId: string,
    powered: boolean,
  ): void {
    switch (opcode) {
      case "OTE":
        this.writeValue(operands[0] ?? "", powered);
        return;
      case "OTL":
        if (powered) this.writeValue(operands[0] ?? "", true);
        return;
      case "OTU":
        if (powered) this.writeValue(operands[0] ?? "", false);
        return;
      case "TON":
        this.updateTon(nodeId, operands[0], this.readNumber(operands[1] ?? "0"), powered);
        return;
      case "TOF":
        this.updateTof(nodeId, operands[0], this.readNumber(operands[1] ?? "0"), powered);
        return;
      case "RTO":
        this.updateRto(nodeId, operands[0], this.readNumber(operands[1] ?? "0"), powered);
        return;
      case "CTU":
        this.updateCtu(nodeId, operands[0], this.readNumber(operands[1] ?? "0"), powered);
        return;
      case "CTD":
        this.updateCtd(nodeId, operands[0], this.readNumber(operands[1] ?? "0"), powered);
        return;
      case "RES":
        if (powered) this.resetTag(operands[0]);
        return;
      case "MOV":
        if (powered) this.writeValue(operands[1] ?? "", this.readNumber(operands[0] ?? "0"));
        return;
      case "ADD":
        if (powered) {
          this.writeValue(
            operands[2] ?? "",
            this.readNumber(operands[0] ?? "0") + this.readNumber(operands[1] ?? "0"),
          );
        }
        return;
      case "SUB":
        if (powered) {
          this.writeValue(
            operands[2] ?? "",
            this.readNumber(operands[0] ?? "0") - this.readNumber(operands[1] ?? "0"),
          );
        }
        return;
      case "MUL":
        if (powered) {
          this.writeValue(
            operands[2] ?? "",
            this.readNumber(operands[0] ?? "0") * this.readNumber(operands[1] ?? "0"),
          );
        }
        return;
      case "DIV": {
        if (!powered) return;
        const divisor = this.readNumber(operands[1] ?? "0");
        if (divisor === 0) throw new ScanFault("Divide by zero in DIV instruction.");
        this.writeValue(operands[2] ?? "", this.readNumber(operands[0] ?? "0") / divisor);
        return;
      }
      case "MOD": {
        if (!powered) return;
        const divisor = this.readNumber(operands[1] ?? "0");
        if (divisor === 0) throw new ScanFault("Modulo by zero in MOD instruction.");
        this.writeValue(operands[2] ?? "", this.readNumber(operands[0] ?? "0") % divisor);
        return;
      }
      case "SCP": {
        if (!powered) return;
        const raw = this.readNumber(operands[0] ?? "0");
        this.writeValue(
          operands[5] ?? "",
          this.scale(
            raw,
            this.readNumber(operands[1] ?? "0"),
            this.readNumber(operands[2] ?? "100"),
            this.readNumber(operands[3] ?? "0"),
            this.readNumber(operands[4] ?? "100"),
          ),
        );
        return;
      }
      default:
        return;
    }
  }

  private scale(raw: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
    if (inMax === inMin) throw new ScanFault("SCP input range cannot be zero.");
    const ratio = (raw - inMin) / (inMax - inMin);
    const scaled = outMin + ratio * (outMax - outMin);
    return Math.min(Math.max(scaled, Math.min(outMin, outMax)), Math.max(outMin, outMax));
  }

  private updateTon(nodeId: string, timerName: string | undefined, preset: number, input: boolean): void {
    const timer = this.ensureTimer(timerName);
    if (!timer) return;
    timer.PRE = Math.max(0, preset);
    if (input) {
      timer.EN = true;
      timer.ACC = Math.min(timer.PRE, timer.ACC + this.scanTimeMs);
      timer.DN = timer.ACC >= timer.PRE;
      timer.TT = !timer.DN;
    } else {
      timer.EN = false;
      timer.ACC = 0;
      timer.TT = false;
      timer.DN = false;
    }
    this.edges.set(`timer:${nodeId}`, input);
  }

  private updateTof(nodeId: string, timerName: string | undefined, preset: number, input: boolean): void {
    const timer = this.ensureTimer(timerName);
    if (!timer) return;
    timer.PRE = Math.max(0, preset);
    if (input) {
      timer.EN = true;
      timer.ACC = 0;
      timer.DN = true;
      timer.TT = false;
    } else if (timer.EN) {
      timer.TT = true;
      timer.ACC = Math.min(timer.PRE, timer.ACC + this.scanTimeMs);
      if (timer.ACC >= timer.PRE) {
        timer.DN = false;
        timer.TT = false;
        timer.EN = false;
      }
    } else {
      timer.DN = false;
      timer.TT = false;
    }
    this.edges.set(`timer:${nodeId}`, input);
  }

  private updateRto(nodeId: string, timerName: string | undefined, preset: number, input: boolean): void {
    const timer = this.ensureTimer(timerName);
    if (!timer) return;
    timer.PRE = Math.max(0, preset);
    if (input && !timer.DN) {
      timer.EN = true;
      timer.ACC = Math.min(timer.PRE, timer.ACC + this.scanTimeMs);
      timer.DN = timer.ACC >= timer.PRE;
      timer.TT = !timer.DN;
    } else {
      timer.EN = false;
      timer.TT = false;
    }
    this.edges.set(`timer:${nodeId}`, input);
  }

  private updateCtu(
    nodeId: string,
    counterName: string | undefined,
    preset: number,
    input: boolean,
  ): void {
    const counter = this.ensureCounter(counterName);
    if (!counter) return;
    counter.PRE = Math.max(0, Math.trunc(preset));
    const key = `ctu:${nodeId}`;
    const previous = this.edges.get(key) ?? false;
    counter.CU = input && !previous;
    if (counter.CU) {
      counter.ACC += 1;
      if (counter.ACC > 32767) {
        counter.OV = true;
        counter.ACC = 32767;
      }
    }
    counter.DN = counter.ACC >= counter.PRE;
    counter.UN = counter.ACC < 0;
    this.edges.set(key, input);
  }

  private updateCtd(
    nodeId: string,
    counterName: string | undefined,
    preset: number,
    input: boolean,
  ): void {
    const counter = this.ensureCounter(counterName);
    if (!counter) return;
    const key = `init:${nodeId}`;
    if (!this.edges.get(key)) {
      counter.ACC = Math.max(0, Math.trunc(preset));
      this.edges.set(key, true);
    }
    counter.PRE = Math.max(0, Math.trunc(preset));
    const edgeKey = `ctd:${nodeId}`;
    const previous = this.edges.get(edgeKey) ?? false;
    counter.CD = input && !previous;
    if (counter.CD) {
      counter.ACC -= 1;
      counter.UN = counter.ACC < 0;
      if (counter.ACC < 0) counter.ACC = 0;
    }
    counter.DN = counter.ACC <= 0;
    this.edges.set(edgeKey, input);
  }

  private ensureTimer(name: string | undefined): TimerValue | undefined {
    if (!name) return undefined;
    if (name.includes(".")) {
      this.warn(`Timer operand "${name}" must be a TIMER tag, not a field.`);
      return undefined;
    }
    if (!this.tags.has(name)) {
      this.addTag({
        name,
        dataType: "TIMER",
        scope: "LOCAL",
        description: "Timer created automatically.",
      });
      this.warnOnce(`implicit:${name}`, `Tag "${name}" was not declared. Created as TIMER.`);
    }
    const value = this.values.get(name);
    if (!value || typeof value !== "object" || !isTimer(value)) {
      this.warn(`Tag "${name}" is not a TIMER. Timer instruction ignored.`);
      return undefined;
    }
    return value;
  }

  private ensureCounter(name: string | undefined): CounterValue | undefined {
    if (!name) return undefined;
    if (name.includes(".")) {
      this.warn(`Counter operand "${name}" must be a COUNTER tag, not a field.`);
      return undefined;
    }
    if (!this.tags.has(name)) {
      this.addTag({
        name,
        dataType: "COUNTER",
        scope: "LOCAL",
        description: "Counter created automatically.",
      });
      this.warnOnce(`implicit:${name}`, `Tag "${name}" was not declared. Created as COUNTER.`);
    }
    const value = this.values.get(name);
    if (!value || typeof value !== "object" || !isCounter(value)) {
      this.warn(`Tag "${name}" is not a COUNTER. Counter instruction ignored.`);
      return undefined;
    }
    return value;
  }

  private resetTag(name: string | undefined): void {
    if (!name) return;
    const ref = this.reference(name);
    if (!ref) {
      this.warn(`Cannot reset unknown tag "${name}".`);
      return;
    }
    if (ref.prop) {
      this.warn(`Reset instruction requires a TIMER or COUNTER tag, not "${name}".`);
      return;
    }
    const value = this.values.get(ref.base);
    if (value && typeof value === "object" && isTimer(value)) {
      value.ACC = 0;
      value.EN = false;
      value.TT = false;
      value.DN = false;
      return;
    }
    if (value && typeof value === "object" && isCounter(value)) {
      value.ACC = 0;
      value.CU = false;
      value.CD = false;
      value.DN = false;
      value.OV = false;
      value.UN = false;
      return;
    }
    this.warn(`Reset target "${name}" is not a TIMER or COUNTER.`);
  }

  private reference(name: string): Reference | undefined {
    if (!name) return undefined;
    if (this.values.has(name)) return { base: name };
    const dot = name.lastIndexOf(".");
    if (dot > 0) {
      const base = name.slice(0, dot);
      const prop = name.slice(dot + 1);
      const value = this.values.get(base);
      if (value && typeof value === "object" && prop in value) {
        return { base, prop };
      }
    }
    return undefined;
  }

  private ensureReferencedTag(name: string, items: LadderItem[]): void {
    if (!name || name.includes(".") || Number.isFinite(Number(name))) return;
    if (this.tags.has(name)) return;
    let type: TagDefinition["dataType"] = "BOOL";
    let role: "input" | "output" | "local" = "local";
    const visit = (list: LadderItem[]) => {
      for (const item of list) {
        if (item.type === "branch") {
          for (const path of item.paths) visit(path);
          continue;
        }
        if (item.operands[0] !== name) continue;
        if (["TON", "TOF", "RTO"].includes(item.opcode)) type = "TIMER";
        if (["CTU", "CTD", "RES"].includes(item.opcode)) type = "COUNTER";
        if (["OTE", "OTL", "OTU"].includes(item.opcode)) role = "output";
        if (["XIC", "XIO", "OSR"].includes(item.opcode)) role = "input";
      }
    };
    visit(items);
    this.addTag({
      name,
      dataType: type,
      scope: role === "local" ? "LOCAL" : role === "input" ? "INPUT" : "OUTPUT",
      description: "Tag created automatically from program logic.",
    });
    this.warnOnce(
      `implicit:${name}`,
      `Tag "${name}" was not declared. Created as ${type} ${role.toUpperCase()}.`,
    );
  }

  private ensureImplicitTag(name: string, type: TagDefinition["dataType"]): void {
    if (!name || this.tags.has(name)) return;
    this.addTag({
      name,
      dataType: type,
      scope: "LOCAL",
      description: "Tag created automatically by the runtime.",
    });
    this.warnOnce(`implicit:${name}`, `Tag "${name}" was not declared. Created as ${type}.`);
  }

  private warn(message: string): void {
    this.warnOnce(message, message);
  }

  private warnOnce(key: string, message: string): void {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    this.warnings.push(message);
  }
}

export function createRuntime(program: PLCProgram): PLCRuntime {
  return new PLCRuntime(program);
}
