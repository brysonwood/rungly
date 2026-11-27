import type { InstructionCategory, InstructionSpec } from "./types";

const operand = (
  name: string,
  kind: InstructionSpec["operands"][number]["kind"],
  placeholder: string,
) => ({ name, kind, placeholder });

export const INSTRUCTIONS: Record<string, InstructionSpec> = {
  XIC: {
    opcode: "XIC",
    label: "Examine If Closed",
    category: "Bit",
    role: "condition",
    description: "Passes power when the tag is TRUE.",
    operands: [operand("Tag", "boolTag", "Start_PB")],
  },
  XIO: {
    opcode: "XIO",
    label: "Examine If Open",
    category: "Bit",
    role: "condition",
    description: "Passes power when the tag is FALSE.",
    operands: [operand("Tag", "boolTag", "Stop_PB")],
  },
  OSR: {
    opcode: "OSR",
    label: "One Shot Rising",
    category: "Bit",
    role: "condition",
    description: "Passes power for one scan on a FALSE → TRUE edge.",
    operands: [operand("Tag", "boolTag", "Start_PB")],
  },
  OTE: {
    opcode: "OTE",
    label: "Output Energize",
    category: "Bit",
    role: "output",
    description: "Sets the tag to the rung state every scan.",
    operands: [operand("Tag", "boolTag", "Motor_Run")],
  },
  OTL: {
    opcode: "OTL",
    label: "Output Latch",
    category: "Bit",
    role: "output",
    description: "Latches the tag TRUE when powered. Requires OTU or RES to clear.",
    operands: [operand("Tag", "boolTag", "Jam_Latched")],
  },
  OTU: {
    opcode: "OTU",
    label: "Output Unlatch",
    category: "Bit",
    role: "output",
    description: "Unlatches the tag to FALSE when powered.",
    operands: [operand("Tag", "boolTag", "Jam_Latched")],
  },
  TON: {
    opcode: "TON",
    label: "Timer On Delay",
    category: "Timer",
    role: "output",
    description: "Times while powered. .DN sets after the preset elapses.",
    operands: [
      operand("Timer", "timerTag", "T_Start"),
      operand("Preset (ms)", "number", "250"),
    ],
  },
  TOF: {
    opcode: "TOF",
    label: "Timer Off Delay",
    category: "Timer",
    role: "output",
    description: "Keeps .DN true for the preset time after power drops.",
    operands: [
      operand("Timer", "timerTag", "T_Stop"),
      operand("Preset (ms)", "number", "500"),
    ],
  },
  RTO: {
    opcode: "RTO",
    label: "Retentive Timer",
    category: "Timer",
    role: "output",
    description: "Accumulates time across power loss until reset.",
    operands: [
      operand("Timer", "timerTag", "T_Total"),
      operand("Preset (ms)", "number", "5000"),
    ],
  },
  CTU: {
    opcode: "CTU",
    label: "Count Up",
    category: "Counter",
    role: "output",
    description: "Increments on each FALSE → TRUE transition. .DN at preset.",
    operands: [
      operand("Counter", "counterTag", "Count_Parts"),
      operand("Preset", "number", "10"),
    ],
  },
  CTD: {
    opcode: "CTD",
    label: "Count Down",
    category: "Counter",
    role: "output",
    description: "Decrements from the preset on each FALSE → TRUE transition.",
    operands: [
      operand("Counter", "counterTag", "Count_Left"),
      operand("Preset", "number", "10"),
    ],
  },
  RES: {
    opcode: "RES",
    label: "Reset",
    category: "Counter",
    role: "output",
    description: "Clears a timer or counter when powered.",
    operands: [operand("Timer / Counter", "anyTag", "Count_Parts")],
  },
  EQU: {
    opcode: "EQU",
    label: "Equal",
    category: "Compare",
    role: "condition",
    description: "Passes power when A = B.",
    operands: [operand("A", "tagOrNumber", "Tank_Level"), operand("B", "tagOrNumber", "60")],
  },
  NEQ: {
    opcode: "NEQ",
    label: "Not Equal",
    category: "Compare",
    role: "condition",
    description: "Passes power when A ≠ B.",
    operands: [operand("A", "tagOrNumber", "Sensor_A"), operand("B", "tagOrNumber", "Sensor_B")],
  },
  LES: {
    opcode: "LES",
    label: "Less Than",
    category: "Compare",
    role: "condition",
    description: "Passes power when A < B.",
    operands: [operand("A", "tagOrNumber", "Tank_Level"), operand("B", "tagOrNumber", "30")],
  },
  LEQ: {
    opcode: "LEQ",
    label: "Less Or Equal",
    category: "Compare",
    role: "condition",
    description: "Passes power when A ≤ B.",
    operands: [operand("A", "tagOrNumber", "Tank_Level"), operand("B", "tagOrNumber", "30")],
  },
  GRT: {
    opcode: "GRT",
    label: "Greater Than",
    category: "Compare",
    role: "condition",
    description: "Passes power when A > B.",
    operands: [operand("A", "tagOrNumber", "Tank_Level"), operand("B", "tagOrNumber", "70")],
  },
  GEQ: {
    opcode: "GEQ",
    label: "Greater Or Equal",
    category: "Compare",
    role: "condition",
    description: "Passes power when A ≥ B.",
    operands: [operand("A", "tagOrNumber", "Tank_Level"), operand("B", "tagOrNumber", "70")],
  },
  LIM: {
    opcode: "LIM",
    label: "Limit",
    category: "Compare",
    role: "condition",
    description: "Passes power when Low ≤ Test ≤ High.",
    operands: [
      operand("Low", "tagOrNumber", "20"),
      operand("Test", "tagOrNumber", "Tank_Level"),
      operand("High", "tagOrNumber", "80"),
    ],
  },
  MOV: {
    opcode: "MOV",
    label: "Move",
    category: "Math",
    role: "output",
    description: "Copies Source into Destination when powered.",
    operands: [
      operand("Source", "tagOrNumber", "0"),
      operand("Destination", "destination", "Tank_Level"),
    ],
  },
  ADD: {
    opcode: "ADD",
    label: "Add",
    category: "Math",
    role: "output",
    description: "Destination = A + B when powered.",
    operands: [
      operand("A", "tagOrNumber", "Total"),
      operand("B", "tagOrNumber", "1"),
      operand("Destination", "destination", "Total"),
    ],
  },
  SUB: {
    opcode: "SUB",
    label: "Subtract",
    category: "Math",
    role: "output",
    description: "Destination = A − B when powered.",
    operands: [
      operand("A", "tagOrNumber", "Total"),
      operand("B", "tagOrNumber", "1"),
      operand("Destination", "destination", "Total"),
    ],
  },
  MUL: {
    opcode: "MUL",
    label: "Multiply",
    category: "Math",
    role: "output",
    description: "Destination = A × B when powered.",
    operands: [
      operand("A", "tagOrNumber", "Raw_Input"),
      operand("B", "tagOrNumber", "100.0"),
      operand("Destination", "destination", "Scaled_Value"),
    ],
  },
  DIV: {
    opcode: "DIV",
    label: "Divide",
    category: "Math",
    role: "output",
    description: "Destination = A ÷ B when powered.",
    operands: [
      operand("A", "tagOrNumber", "Raw_Input"),
      operand("B", "tagOrNumber", "32767.0"),
      operand("Destination", "destination", "Ratio"),
    ],
  },
  MOD: {
    opcode: "MOD",
    label: "Modulo",
    category: "Math",
    role: "output",
    description: "Destination = A MOD B when powered.",
    operands: [
      operand("A", "tagOrNumber", "Count"),
      operand("B", "tagOrNumber", "10"),
      operand("Destination", "destination", "Remainder"),
    ],
  },
  SCP: {
    opcode: "SCP",
    label: "Scale With Parameters",
    category: "Math",
    role: "output",
    description: "Scales a raw input between two ranges (clamped).",
    operands: [
      operand("Input", "tagOrNumber", "Raw_Input"),
      operand("In Min", "number", "0"),
      operand("In Max", "number", "32767"),
      operand("Out Min", "number", "0"),
      operand("Out Max", "number", "100"),
      operand("Destination", "destination", "Scaled_Value"),
    ],
  },
  NOP: {
    opcode: "NOP",
    label: "No Operation",
    category: "Program",
    role: "output",
    description: "Does nothing. Useful as a placeholder.",
    operands: [],
  },
  AFI: {
    opcode: "AFI",
    label: "Always False",
    category: "Program",
    role: "output",
    description: "Always blocks power. Used to disable a rung during commissioning.",
    operands: [],
  },
};

export const INSTRUCTION_CATEGORIES: InstructionCategory[] = [
  "Bit",
  "Timer",
  "Counter",
  "Compare",
  "Math",
  "Program",
];

export function getInstruction(opcode: string): InstructionSpec | undefined {
  return INSTRUCTIONS[opcode.toUpperCase()];
}

export function isConditionOpcode(opcode: string): boolean {
  return getInstruction(opcode)?.role === "condition";
}

export function instructionCategoryColor(category: InstructionCategory): string {
  switch (category) {
    case "Bit":
      return "text-accent-bright";
    case "Timer":
      return "text-amber";
    case "Counter":
      return "text-violet";
    case "Compare":
      return "text-cyan";
    case "Math":
      return "text-rose";
    default:
      return "text-muted";
  }
}
