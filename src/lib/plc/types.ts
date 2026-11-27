export type PLCDialect = "ALLEN_BRADLEY" | "AUTOMATION_DIRECT" | "SIEMENS" | "IEC_61131";
export type PLCLanguage = "LADDER" | "STRUCTURED_TEXT";
export type PLCDataType =
  | "BOOL"
  | "SINT"
  | "INT"
  | "DINT"
  | "REAL"
  | "TIMER"
  | "COUNTER"
  | "CONTROL";

export type TagScope = "INPUT" | "OUTPUT" | "LOCAL" | "SYSTEM";

export interface TimerValue {
  PRE: number;
  ACC: number;
  EN: boolean;
  TT: boolean;
  DN: boolean;
}

export interface CounterValue {
  PRE: number;
  ACC: number;
  CU: boolean;
  CD: boolean;
  DN: boolean;
  OV: boolean;
  UN: boolean;
}

export type TagValue = boolean | number | TimerValue | CounterValue;

export interface TagDefinition {
  name: string;
  dataType: PLCDataType;
  scope: TagScope;
  initialValue?: boolean | number;
  description?: string;
  unit?: string;
  min?: number;
  max?: number;
  readOnly?: boolean;
}

export interface InstructionNode {
  id: string;
  type: "instruction";
  opcode: string;
  operands: string[];
}

export interface BranchNode {
  id: string;
  type: "branch";
  paths: LadderItem[][];
}

export type LadderItem = InstructionNode | BranchNode;

export interface LadderRung {
  id: string;
  comment?: string;
  items: LadderItem[];
}

export interface PLCProgram {
  dialect: PLCDialect;
  language: PLCLanguage;
  scanTimeMs: number;
  tags: TagDefinition[];
  rungs?: LadderRung[];
  stCode?: string;
}

export interface WaveSample {
  timeMs: number;
  values: Record<string, boolean | number>;
}

export interface TestStep {
  atTimeMs: number;
  setInputs?: Record<string, boolean | number>;
  expectedOutputs?: Record<string, boolean | number>;
  tolerance?: number;
  assertionMessage?: string;
}

export interface TestCase {
  id: string;
  name: string;
  description?: string;
  isHidden?: boolean;
  durationMs: number;
  scanStepMs?: number;
  steps: TestStep[];
}

export interface CompileError {
  message: string;
  line: number;
  column: number;
}

export interface CaseFailure {
  timeMs: number;
  message: string;
  expected?: boolean | number;
  actual?: boolean | number;
  tag?: string;
}

export interface CaseResult {
  caseId: string;
  name: string;
  hidden: boolean;
  passed: boolean;
  totalChecks: number;
  passedChecks: number;
  failures: CaseFailure[];
  samples: WaveSample[];
  scanCount: number;
  avgScanUs: number;
  fault?: string;
}

export interface TestRunResult {
  passed: boolean;
  cases: CaseResult[];
  totalChecks: number;
  passedChecks: number;
  totalScans: number;
  avgScanUs: number;
  compileErrors: CompileError[];
  fault?: string;
}

export interface ScanTrace {
  timeMs: number;
  scanIndex: number;
  nodeStates: Record<string, boolean>;
  rungStates: Record<string, boolean>;
  fault?: string;
}

export type InstructionCategory =
  | "Bit"
  | "Timer"
  | "Counter"
  | "Compare"
  | "Math"
  | "Program";

export type OperandKind =
  | "boolTag"
  | "timerTag"
  | "counterTag"
  | "anyTag"
  | "number"
  | "tagOrNumber"
  | "destination";

export interface OperandSpec {
  name: string;
  kind: OperandKind;
  placeholder: string;
}

export interface InstructionSpec {
  opcode: string;
  label: string;
  category: InstructionCategory;
  description: string;
  role: "condition" | "output";
  operands: OperandSpec[];
}
