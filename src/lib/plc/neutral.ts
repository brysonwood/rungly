import { INSTRUCTIONS } from "./instructions";
import type { BranchNode, InstructionNode, LadderItem } from "./types";
import { uid } from "./util";

interface Token {
  type: "word" | "lparen" | "rparen" | "lbracket" | "rbracket" | "pipe" | "comma" | "semicolon";
  value: string;
  index: number;
}

export class NeutralTextError extends Error {
  index: number;

  constructor(message: string, index = 0) {
    super(message);
    this.name = "NeutralTextError";
    this.index = index;
  }
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    const single: Record<string, Token["type"]> = {
      "(": "lparen",
      ")": "rparen",
      "[": "lbracket",
      "]": "rbracket",
      "|": "pipe",
      ",": "comma",
      ";": "semicolon",
    };
    if (single[ch]) {
      tokens.push({ type: single[ch], value: ch, index: i });
      i += 1;
      continue;
    }
    const start = i;
    while (i < source.length && !/[\s()[\]|,;]/.test(source[i])) i += 1;
    if (i === start) {
      throw new NeutralTextError(`Unexpected character "${ch}"`, i);
    }
    tokens.push({ type: "word", value: source.slice(start, i), index: start });
  }
  return tokens;
}

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  parse(): LadderItem[] {
    const items = this.parseItems(new Set());
    if (this.pos < this.tokens.length) {
      const token = this.tokens[this.pos];
      throw new NeutralTextError(`Unexpected "${token.value}"`, token.index);
    }
    return items;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private parseItems(stops: Set<Token["type"]>): LadderItem[] {
    const items: LadderItem[] = [];
    while (this.pos < this.tokens.length) {
      const token = this.peek();
      if (!token || stops.has(token.type)) break;
      if (token.type === "semicolon" || token.type === "comma" || token.type === "pipe") {
        this.pos += 1;
        continue;
      }
      if (token.type === "lbracket") {
        items.push(this.parseBranch());
        continue;
      }
      if (token.type === "word") {
        items.push(this.parseInstruction());
        continue;
      }
      throw new NeutralTextError(`Unexpected "${token.value}"`, token.index);
    }
    return items;
  }

  private parseBranch(): BranchNode {
    const open = this.tokens[this.pos];
    this.pos += 1;
    const paths: LadderItem[][] = [];
    let current = this.parseItems(new Set(["pipe", "rbracket"]));
    paths.push(current);
    while (this.peek()?.type === "pipe") {
      this.pos += 1;
      current = this.parseItems(new Set(["pipe", "rbracket"]));
      paths.push(current);
    }
    const close = this.peek();
    if (close?.type !== "rbracket") {
      throw new NeutralTextError("Missing closing ] for branch", open.index);
    }
    this.pos += 1;
    if (paths.length === 0) paths.push([]);
    return { id: uid("br"), type: "branch", paths };
  }

  private parseInstruction(): InstructionNode {
    const token = this.tokens[this.pos];
    this.pos += 1;
    const opcode = token.value.toUpperCase();
    if (!INSTRUCTIONS[opcode]) {
      throw new NeutralTextError(`Unknown instruction "${token.value}"`, token.index);
    }
    const operands: string[] = [];
    if (this.peek()?.type === "lparen") {
      this.pos += 1;
      while (this.pos < this.tokens.length) {
        const next = this.peek();
        if (!next) break;
        if (next.type === "rparen") {
          this.pos += 1;
          break;
        }
        if (next.type === "comma") {
          this.pos += 1;
          continue;
        }
        if (next.type === "word") {
          operands.push(next.value);
          this.pos += 1;
          continue;
        }
        throw new NeutralTextError(`Unexpected "${next.value}" in ${opcode}`, next.index);
      }
      while (operands.length < (INSTRUCTIONS[opcode]?.operands.length ?? 0)) {
        operands.push("");
      }
    }
    return { id: uid("ins"), type: "instruction", opcode, operands };
  }
}

export function parseNeutralText(source: string): LadderItem[] {
  return new Parser(source).parse();
}

export function serializeInstruction(node: InstructionNode): string {
  if (node.operands.length === 0) return node.opcode;
  return `${node.opcode}(${node.operands.join(",")})`;
}

export function serializeItem(item: LadderItem): string {
  if (item.type === "instruction") return serializeInstruction(item);
  return `[${item.paths.map((path) => path.map(serializeItem).join(" ")).join("|")}]`;
}

export function rungToNeutralText(items: LadderItem[]): string {
  return items.map(serializeItem).join(" ");
}

export function rungsToNeutralText(rungs: { items: LadderItem[] }[]): string {
  return rungs.map((rung) => rungToNeutralText(rung.items)).join("\n");
}

export function walkItems(items: LadderItem[], visit: (item: LadderItem) => void): void {
  for (const item of items) {
    visit(item);
    if (item.type === "branch") {
      for (const path of item.paths) walkItems(path, visit);
    }
  }
}

export function countInstructions(items: LadderItem[]): number {
  let count = 0;
  walkItems(items, (item) => {
    if (item.type === "instruction") count += 1;
  });
  return count;
}

export function collectOperandTags(items: LadderItem[]): string[] {
  const tags = new Set<string>();
  walkItems(items, (item) => {
    if (item.type === "instruction") {
      for (const operand of item.operands) {
        if (operand && !Number.isFinite(Number(operand))) tags.add(operand);
      }
    }
  });
  return Array.from(tags);
}
