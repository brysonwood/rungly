export type FbdOperator = "AND" | "OR" | "NOT" | "GT" | "LT" | "ADD" | "SUB" | "MUL" | "DIV" | "MOVE";

export interface FbdBlock {
  id: string;
  op: FbdOperator;
  inputs: string[];
  output: string;
  label?: string;
}

export interface SfcAction {
  tag: string;
  value: boolean | number;
}

export interface SfcStep {
  id: string;
  name: string;
  actions: SfcAction[];
  presetMs: number;
  transition: string;
  next: string;
}

export interface SfcProgram {
  initialStep: string;
  steps: SfcStep[];
}

export interface CompileLanguageResult {
  code: string;
  errors: { line: number; column: number; message: string }[];
}

const binaryOperators: Partial<Record<FbdOperator, string>> = {
  AND: "AND",
  OR: "OR",
  GT: ">",
  LT: "<",
  ADD: "+",
  SUB: "-",
  MUL: "*",
  DIV: "/",
};

export function compileFbd(blocks: FbdBlock[]): string {
  return blocks
    .map((block) => {
      if (!block.output.trim()) return "";
      const input = (index: number) => block.inputs[index]?.trim() || "FALSE";
      if (block.op === "NOT") return `${block.output} := NOT (${input(0)});`;
      if (block.op === "MOVE") return `${block.output} := ${input(0)};`;
      const operator = binaryOperators[block.op] ?? "AND";
      return `${block.output} := (${input(0)}) ${operator} (${input(1)});`;
    })
    .filter(Boolean)
    .join("\n");
}

export function compileSfc(program: SfcProgram): string {
  const indexFor = (id: string) => program.steps.findIndex((step) => step.id === id);
  const lines: string[] = [
    "IF S:FS THEN",
    "  SFC_State := 0;",
    "  SFC_LastState := -1;",
    "END_IF;",
    "CASE SFC_State OF",
  ];

  program.steps.forEach((step, index) => {
    lines.push(`  ${index}:`);
    for (const action of step.actions) {
      lines.push(`    ${action.tag} := ${typeof action.value === "boolean" ? (action.value ? "TRUE" : "FALSE") : action.value};`);
    }
    lines.push(`    SFC_Preset := ${Math.max(10, step.presetMs)};`);
    const next = Math.max(0, indexFor(step.next));
    lines.push(`    IF ${step.transition || "FALSE"} THEN`);
    lines.push(`      SFC_State := ${next};`);
    lines.push("    END_IF;");
  });

  lines.push("END_CASE;");
  lines.push("TON(SFC_Timer, SFC_Preset, TRUE);");
  lines.push("IF SFC_State <> SFC_LastState THEN");
  lines.push("  RES(SFC_Timer);");
  lines.push("  SFC_LastState := SFC_State;");
  lines.push("END_IF;");
  return lines.join("\n");
}

export function compileIl(source: string): CompileLanguageResult {
  const errors: CompileLanguageResult["errors"] = [];
  const assignments: string[] = [];
  let accumulator = "";
  const lines = source.split(/\r?\n/);

  lines.forEach((raw, lineIndex) => {
    const line = raw.replace(/\(\*.*?\*\)/g, "").split("//")[0].trim();
    if (!line) return;
    const [mnemonicRaw, ...rest] = line.split(/\s+/);
    const mnemonic = mnemonicRaw.toUpperCase();
    const operand = rest.join(" ").trim();
    const tag = operand || "FALSE";

    switch (mnemonic) {
      case "LD":
        accumulator = `(${tag})`;
        break;
      case "LDN":
        accumulator = `(NOT ${tag})`;
        break;
      case "AND":
        if (!accumulator) errors.push({ line: lineIndex + 1, column: 1, message: "AND requires a previous LD." });
        else accumulator = `(${accumulator}) AND (${tag})`;
        break;
      case "ANDN":
        if (!accumulator) errors.push({ line: lineIndex + 1, column: 1, message: "ANDN requires a previous LD." });
        else accumulator = `(${accumulator}) AND (NOT ${tag})`;
        break;
      case "OR":
        if (!accumulator) errors.push({ line: lineIndex + 1, column: 1, message: "OR requires a previous LD." });
        else accumulator = `(${accumulator}) OR (${tag})`;
        break;
      case "ORN":
        if (!accumulator) errors.push({ line: lineIndex + 1, column: 1, message: "ORN requires a previous LD." });
        else accumulator = `(${accumulator}) OR (NOT ${tag})`;
        break;
      case "ST":
      case "OUT":
        if (!accumulator) errors.push({ line: lineIndex + 1, column: 1, message: `${mnemonic} requires a previous LD.` });
        else if (!operand) errors.push({ line: lineIndex + 1, column: 1, message: `${mnemonic} requires a destination tag.` });
        else assignments.push(`${operand} := ${accumulator};`);
        break;
      default:
        errors.push({
          line: lineIndex + 1,
          column: 1,
          message: `Unsupported IL mnemonic "${mnemonicRaw}". This lab supports LD, LDN, AND, ANDN, OR, ORN, ST, and OUT.`,
        });
    }
  });

  return { code: assignments.join("\n"), errors };
}

export const FBD_SEAL_IN: FbdBlock[] = [
  { id: "fbd-1", op: "OR", inputs: ["Start_PB", "Motor_Run"], output: "Run_Path", label: "Start or hold" },
  { id: "fbd-2", op: "NOT", inputs: ["Stop_PB"], output: "Stop_OK", label: "Stop healthy" },
  { id: "fbd-3", op: "AND", inputs: ["Run_Path", "Stop_OK"], output: "Motor_Run", label: "Drive output" },
];

export const SFC_TRAFFIC: SfcProgram = {
  initialStep: "red",
  steps: [
    {
      id: "red",
      name: "Red",
      actions: [
        { tag: "Red", value: true },
        { tag: "Green", value: false },
        { tag: "Yellow", value: false },
      ],
      presetMs: 1000,
      transition: "SFC_Timer.DN",
      next: "green",
    },
    {
      id: "green",
      name: "Green",
      actions: [
        { tag: "Red", value: false },
        { tag: "Green", value: true },
        { tag: "Yellow", value: false },
      ],
      presetMs: 700,
      transition: "SFC_Timer.DN",
      next: "yellow",
    },
    {
      id: "yellow",
      name: "Yellow",
      actions: [
        { tag: "Red", value: false },
        { tag: "Green", value: false },
        { tag: "Yellow", value: true },
      ],
      presetMs: 500,
      transition: "SFC_Timer.DN",
      next: "red",
    },
  ],
};

export const IL_SEAL_IN = `LD Start_PB
OR Motor_Run
ANDN Stop_PB
ST Motor_Run`;
