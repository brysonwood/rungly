import type {
  BranchNode,
  InstructionNode,
  LadderItem,
  LadderRung,
  PLCDataType,
  TagDefinition,
  TagScope,
  TestStep,
} from "../plc/types";

export function tagDef(
  name: string,
  dataType: PLCDataType,
  scope: TagScope,
  options: Partial<Omit<TagDefinition, "name" | "dataType" | "scope">> = {},
): TagDefinition {
  return { name, dataType, scope, ...options };
}

export function ins(id: string, opcode: string, ...operands: string[]): InstructionNode {
  return { id, type: "instruction", opcode, operands };
}

export function branch(id: string, ...paths: LadderItem[][]): BranchNode {
  return { id, type: "branch", paths };
}

export function rung(id: string, comment: string, ...items: LadderItem[]): LadderRung {
  return { id, comment, items };
}

export function blankRung(id: string, comment = "New rung"): LadderRung {
  return { id, comment, items: [] };
}

export function step(
  atTimeMs: number,
  inputs?: Record<string, boolean | number>,
  expected?: Record<string, boolean | number>,
  message?: string,
  tolerance?: number,
): TestStep {
  return {
    atTimeMs,
    setInputs: inputs,
    expectedOutputs: expected,
    assertionMessage: message,
    tolerance,
  };
}
