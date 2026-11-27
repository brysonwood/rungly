import type { CompileError } from "./types";

type TokenType = "ident" | "number" | "op" | "eof";

interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export type StValue = number | boolean;

export interface StExpr {
  kind: "number" | "bool" | "ref" | "unary" | "binary" | "call";
  value?: number | boolean | string;
  op?: string;
  expr?: StExpr;
  left?: StExpr;
  right?: StExpr;
  name?: string;
  args?: StExpr[];
  line: number;
  column: number;
}

export type StStmt =
  | { kind: "assign"; target: string; expr: StExpr; line: number; column: number }
  | { kind: "call"; name: string; args: StExpr[]; callId: string; line: number; column: number }
  | {
      kind: "if";
      branches: { cond: StExpr; body: StStmt[] }[];
      elseBody: StStmt[];
      line: number;
      column: number;
    }
  | {
      kind: "for";
      variable: string;
      from: StExpr;
      to: StExpr;
      by?: StExpr;
      body: StStmt[];
      line: number;
      column: number;
    }
  | { kind: "while"; cond: StExpr; body: StStmt[]; line: number; column: number }
  | { kind: "repeat"; body: StStmt[]; cond: StExpr; line: number; column: number }
  | {
      kind: "case";
      expr: StExpr;
      cases: { values: StExpr[]; body: StStmt[] }[];
      elseBody: StStmt[];
      line: number;
      column: number;
    }
  | { kind: "exit"; line: number; column: number };

export interface StProgram {
  body: StStmt[];
}

export interface StCompileResult {
  program?: StProgram;
  errors: CompileError[];
}

export interface StCallArg {
  ref?: string;
  value?: StValue;
}

export interface StContext {
  read(name: string): StValue;
  write(name: string, value: StValue): void;
  callBlock(opcode: string, args: StCallArg[], callId: string): void;
  consumeOp(count?: number): void;
}

export class StRuntimeError extends Error {
  line: number;

  constructor(message: string, line = 0) {
    super(message);
    this.name = "StRuntimeError";
    this.line = line;
  }
}

class StParseError extends StRuntimeError {
  column: number;

  constructor(message: string, line: number, column: number) {
    super(message, line);
    this.name = "StParseError";
    this.column = column;
  }
}

class BreakSignal extends Error {}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let column = 1;
  const advance = (count = 1) => {
    for (let n = 0; n < count; n += 1) {
      if (source[i] === "\n") {
        line += 1;
        column = 1;
      } else {
        column += 1;
      }
      i += 1;
    }
  };

  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      advance();
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") advance();
      continue;
    }
    if (ch === "(" && source[i + 1] === "*") {
      const startLine = line;
      const startColumn = column;
      advance(2);
      let depth = 1;
      while (i < source.length && depth > 0) {
        if (source[i] === "(" && source[i + 1] === "*") {
          depth += 1;
          advance(2);
        } else if (source[i] === "*" && source[i + 1] === ")") {
          depth -= 1;
          advance(2);
        } else {
          advance();
        }
      }
      if (depth > 0) throw new StParseError("Unterminated comment", startLine, startColumn);
      continue;
    }
    if (/[0-9]/.test(ch)) {
      const startLine = line;
      const startColumn = column;
      const start = i;
      while (i < source.length && /[0-9]/.test(source[i])) advance();
      if (source[i] === "." && /[0-9]/.test(source[i + 1] ?? "")) {
        advance();
        while (i < source.length && /[0-9]/.test(source[i])) advance();
      }
      if (/[eE]/.test(source[i] ?? "")) {
        const save = i;
        advance();
        if (/[+-]/.test(source[i] ?? "")) advance();
        if (!/[0-9]/.test(source[i] ?? "")) {
          i = save;
        } else {
          while (i < source.length && /[0-9]/.test(source[i])) advance();
        }
      }
      tokens.push({
        type: "number",
        value: source.slice(start, i),
        line: startLine,
        column: startColumn,
      });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const startLine = line;
      const startColumn = column;
      const start = i;
      while (i < source.length) {
        if (/[A-Za-z0-9_.]/.test(source[i])) {
          advance();
          continue;
        }
        if (source[i] === ":" && /[A-Za-z0-9_]/.test(source[i + 1] ?? "")) {
          advance();
          continue;
        }
        break;
      }
      tokens.push({
        type: "ident",
        value: source.slice(start, i),
        line: startLine,
        column: startColumn,
      });
      continue;
    }
    const startLine = line;
    const startColumn = column;
    const two = source.slice(i, i + 2);
    if ([":=", "<=", ">=", "<>"].includes(two)) {
      tokens.push({ type: "op", value: two, line: startLine, column: startColumn });
      advance(2);
      continue;
    }
    if ("+-*/=<>(),;:".includes(ch)) {
      tokens.push({ type: "op", value: ch, line: startLine, column: startColumn });
      advance();
      continue;
    }
    throw new StParseError(`Unexpected character "${ch}"`, startLine, startColumn);
  }
  tokens.push({ type: "eof", value: "", line, column });
  return tokens;
}

let callSeq = 0;

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  parse(): StProgram {
    const body = this.parseStatements(() => this.current().type === "eof");
    this.expectType("eof");
    return { body };
  }

  private current(): Token {
    return this.tokens[this.pos];
  }

  private peek(offset = 1): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private isKeyword(word: string, offset = 0): boolean {
    const token = offset === 0 ? this.current() : this.peek(offset);
    return token.type === "ident" && token.value.toUpperCase() === word;
  }

  private takeKeyword(word: string): boolean {
    if (this.isKeyword(word)) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  private expectKeyword(word: string): void {
    if (!this.takeKeyword(word)) {
      this.fail(`Expected ${word}`);
    }
  }

  private matchOp(value: string): boolean {
    if (this.current().type === "op" && this.current().value === value) {
      this.pos += 1;
      return true;
    }
    return false;
  }

  private expectOp(value: string): void {
    if (!this.matchOp(value)) this.fail(`Expected "${value}"`);
  }

  private expectIdent(): Token {
    const token = this.current();
    if (token.type !== "ident") this.fail("Expected a tag name");
    this.pos += 1;
    return token;
  }

  private expectType(type: TokenType): void {
    if (this.current().type !== type) this.fail(`Expected ${type}`);
    this.pos += 1;
  }

  private fail(message: string): never {
    const token = this.current();
    throw new StParseError(message, token.line, token.column);
  }

  private atStop(stop: () => boolean): boolean {
    return stop() || this.current().type === "eof";
  }

  private parseStatements(stop: () => boolean): StStmt[] {
    const body: StStmt[] = [];
    while (!this.atStop(stop)) {
      if (this.matchOp(";")) continue;
      if (this.isKeyword("ELSE") || this.isKeyword("ELSIF") || this.isKeyword("END_IF") ||
        this.isKeyword("END_CASE") || this.isKeyword("END_FOR") || this.isKeyword("END_WHILE") ||
        this.isKeyword("END_REPEAT") || this.isKeyword("UNTIL")) {
        break;
      }
      const statement = this.parseStatement();
      if (statement) body.push(statement);
    }
    return body;
  }

  private parseStatement(): StStmt | null {
    const token = this.current();
    if (this.isKeyword("IF")) return this.parseIf();
    if (this.isKeyword("FOR")) return this.parseFor();
    if (this.isKeyword("WHILE")) return this.parseWhile();
    if (this.isKeyword("REPEAT")) return this.parseRepeat();
    if (this.isKeyword("CASE")) return this.parseCase();
    if (this.isKeyword("EXIT")) {
      this.pos += 1;
      this.matchOp(";");
      return { kind: "exit", line: token.line, column: token.column };
    }
    if (this.isKeyword("RETURN")) {
      this.pos += 1;
      this.matchOp(";");
      return { kind: "exit", line: token.line, column: token.column };
    }

    const target = this.expectIdent();
    if (this.matchOp(":=")) {
      const expr = this.parseExpression();
      this.matchOp(";");
      return {
        kind: "assign",
        target: target.value,
        expr,
        line: target.line,
        column: target.column,
      };
    }
    if (this.matchOp("(")) {
      const args: StExpr[] = [];
      if (!this.matchOp(")")) {
        do {
          args.push(this.parseExpression());
        } while (this.matchOp(","));
        this.expectOp(")");
      }
      this.matchOp(";");
      callSeq += 1;
      return {
        kind: "call",
        name: target.value,
        args,
        callId: `st_${callSeq}`,
        line: target.line,
        column: target.column,
      };
    }
    this.fail(`Unexpected "${target.value}" after tag name`);
  }

  private parseIf(): StStmt {
    const start = this.current();
    this.expectKeyword("IF");
    const branches: { cond: StExpr; body: StStmt[] }[] = [];
    const cond = this.parseExpression();
    this.expectKeyword("THEN");
    branches.push({
      cond,
      body: this.parseStatements(() => this.isKeyword("ELSIF") || this.isKeyword("ELSE") || this.isKeyword("END_IF")),
    });
    while (this.takeKeyword("ELSIF")) {
      const branchCond = this.parseExpression();
      this.expectKeyword("THEN");
      branches.push({
        cond: branchCond,
        body: this.parseStatements(
          () => this.isKeyword("ELSIF") || this.isKeyword("ELSE") || this.isKeyword("END_IF"),
        ),
      });
    }
    let elseBody: StStmt[] = [];
    if (this.takeKeyword("ELSE")) {
      elseBody = this.parseStatements(() => this.isKeyword("END_IF"));
    }
    this.expectKeyword("END_IF");
    this.matchOp(";");
    return { kind: "if", branches, elseBody, line: start.line, column: start.column };
  }

  private parseFor(): StStmt {
    const start = this.current();
    this.expectKeyword("FOR");
    const variable = this.expectIdent().value;
    this.expectOp(":=");
    const from = this.parseExpression();
    this.expectKeyword("TO");
    const to = this.parseExpression();
    let by: StExpr | undefined;
    if (this.takeKeyword("BY")) by = this.parseExpression();
    this.expectKeyword("DO");
    const body = this.parseStatements(() => this.isKeyword("END_FOR"));
    this.expectKeyword("END_FOR");
    this.matchOp(";");
    return { kind: "for", variable, from, to, by, body, line: start.line, column: start.column };
  }

  private parseWhile(): StStmt {
    const start = this.current();
    this.expectKeyword("WHILE");
    const cond = this.parseExpression();
    this.expectKeyword("DO");
    const body = this.parseStatements(() => this.isKeyword("END_WHILE"));
    this.expectKeyword("END_WHILE");
    this.matchOp(";");
    return { kind: "while", cond, body, line: start.line, column: start.column };
  }

  private parseRepeat(): StStmt {
    const start = this.current();
    this.expectKeyword("REPEAT");
    const body = this.parseStatements(() => this.isKeyword("UNTIL"));
    this.expectKeyword("UNTIL");
    const cond = this.parseExpression();
    this.expectKeyword("END_REPEAT");
    this.matchOp(";");
    return { kind: "repeat", body, cond, line: start.line, column: start.column };
  }

  private isCaseLabelStart(): boolean {
    const token = this.current();
    if (token.type !== "number" && token.type !== "ident") return false;
    let offset = 1;
    while (this.peek(offset).type === "op" && [",", "-", "+"].includes(this.peek(offset).value)) {
      offset += 1;
      if (this.peek(offset).type === "number" || this.peek(offset).type === "ident") offset += 1;
    }
    const next = this.peek(offset);
    return next.type === "op" && next.value === ":";
  }

  private parseCase(): StStmt {
    const start = this.current();
    this.expectKeyword("CASE");
    const expr = this.parseExpression();
    this.expectKeyword("OF");
    const cases: { values: StExpr[]; body: StStmt[] }[] = [];
    while (!this.isKeyword("ELSE") && !this.isKeyword("END_CASE") && this.current().type !== "eof") {
      const values: StExpr[] = [this.parseExpression()];
      while (this.matchOp(",")) values.push(this.parseExpression());
      this.expectOp(":");
      const body = this.parseStatements(
        () => this.isKeyword("ELSE") || this.isKeyword("END_CASE") || this.isCaseLabelStart(),
      );
      cases.push({ values, body });
    }
    let elseBody: StStmt[] = [];
    if (this.takeKeyword("ELSE")) {
      elseBody = this.parseStatements(() => this.isKeyword("END_CASE"));
    }
    this.expectKeyword("END_CASE");
    this.matchOp(";");
    return { kind: "case", expr, cases, elseBody, line: start.line, column: start.column };
  }

  parseExpression(): StExpr {
    return this.parseOr();
  }

  private parseOr(): StExpr {
    let left = this.parseXor();
    while (this.takeKeyword("OR")) {
      const right = this.parseXor();
      left = { kind: "binary", op: "OR", left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseXor(): StExpr {
    let left = this.parseAnd();
    while (this.takeKeyword("XOR")) {
      const right = this.parseAnd();
      left = { kind: "binary", op: "XOR", left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseAnd(): StExpr {
    let left = this.parseComparison();
    while (this.takeKeyword("AND")) {
      const right = this.parseComparison();
      left = { kind: "binary", op: "AND", left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseComparison(): StExpr {
    let left = this.parseAdditive();
    while (
      this.current().type === "op" &&
      ["=", "<>", "<", ">", "<=", ">="].includes(this.current().value)
    ) {
      const op = this.current().value;
      this.pos += 1;
      const right = this.parseAdditive();
      left = { kind: "binary", op, left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseAdditive(): StExpr {
    let left = this.parseTerm();
    while (this.current().type === "op" && ["+", "-"].includes(this.current().value)) {
      const op = this.current().value;
      this.pos += 1;
      const right = this.parseTerm();
      left = { kind: "binary", op, left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseTerm(): StExpr {
    let left = this.parseUnary();
    while (
      (this.current().type === "op" && ["*", "/"].includes(this.current().value)) ||
      this.isKeyword("MOD")
    ) {
      const op = this.current().type === "op" ? this.current().value : "MOD";
      this.pos += 1;
      const right = this.parseUnary();
      left = { kind: "binary", op, left, right, line: left.line, column: left.column };
    }
    return left;
  }

  private parseUnary(): StExpr {
    if (this.current().type === "op" && ["-", "+"].includes(this.current().value)) {
      const op = this.current().value;
      const token = this.current();
      this.pos += 1;
      const expr = this.parseUnary();
      return { kind: "unary", op, expr, line: token.line, column: token.column };
    }
    if (this.takeKeyword("NOT")) {
      const token = this.tokens[this.pos - 1];
      const expr = this.parseUnary();
      return { kind: "unary", op: "NOT", expr, line: token.line, column: token.column };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): StExpr {
    const token = this.current();
    if (token.type === "number") {
      this.pos += 1;
      return { kind: "number", value: Number(token.value), line: token.line, column: token.column };
    }
    if (this.takeKeyword("TRUE")) {
      return { kind: "bool", value: true, line: token.line, column: token.column };
    }
    if (this.takeKeyword("FALSE")) {
      return { kind: "bool", value: false, line: token.line, column: token.column };
    }
    if (token.type === "ident") {
      this.pos += 1;
      if (this.matchOp("(")) {
        const args: StExpr[] = [];
        if (!this.matchOp(")")) {
          do {
            args.push(this.parseExpression());
          } while (this.matchOp(","));
          this.expectOp(")");
        }
        return {
          kind: "call",
          name: token.value,
          args,
          line: token.line,
          column: token.column,
        };
      }
      return { kind: "ref", name: token.value, line: token.line, column: token.column };
    }
    if (this.matchOp("(")) {
      const expr = this.parseExpression();
      this.expectOp(")");
      return expr;
    }
    this.fail("Expected an expression");
  }
}

export function compileSt(source: string): StCompileResult {
  try {
    const program = new Parser(source).parse();
    return { program, errors: [] };
  } catch (error) {
    if (error instanceof StParseError) {
      return {
        errors: [{ message: error.message, line: error.line, column: error.column }],
      };
    }
    return {
      errors: [
        {
          message: error instanceof Error ? error.message : "Compilation failed",
          line: 1,
          column: 1,
        },
      ],
    };
  }
}

function truthy(value: StValue): boolean {
  return typeof value === "boolean" ? value : value !== 0;
}

function numeric(value: StValue): number {
  return typeof value === "boolean" ? (value ? 1 : 0) : value;
}

function evaluateExpr(expr: StExpr, ctx: StContext): StValue {
  ctx.consumeOp();
  switch (expr.kind) {
    case "number":
      return Number(expr.value);
    case "bool":
      return Boolean(expr.value);
    case "ref":
      return ctx.read(String(expr.name));
    case "unary": {
      const value = evaluateExpr(expr.expr!, ctx);
      if (expr.op === "NOT") return !truthy(value);
      if (expr.op === "-") return -numeric(value);
      return numeric(value);
    }
    case "binary": {
      const left = evaluateExpr(expr.left!, ctx);
      const right = evaluateExpr(expr.right!, ctx);
      switch (expr.op) {
        case "AND":
          return truthy(left) && truthy(right);
        case "OR":
          return truthy(left) || truthy(right);
        case "XOR":
          return truthy(left) !== truthy(right);
        case "=":
          return numeric(left) === numeric(right);
        case "<>":
          return numeric(left) !== numeric(right);
        case "<":
          return numeric(left) < numeric(right);
        case ">":
          return numeric(left) > numeric(right);
        case "<=":
          return numeric(left) <= numeric(right);
        case ">=":
          return numeric(left) >= numeric(right);
        case "+":
          return numeric(left) + numeric(right);
        case "-":
          return numeric(left) - numeric(right);
        case "*":
          return numeric(left) * numeric(right);
        case "/": {
          const divisor = numeric(right);
          if (divisor === 0) throw new StRuntimeError("Divide by zero", expr.line);
          return numeric(left) / divisor;
        }
        case "MOD": {
          const divisor = numeric(right);
          if (divisor === 0) throw new StRuntimeError("Modulo by zero", expr.line);
          return numeric(left) % divisor;
        }
        default:
          throw new StRuntimeError(`Unsupported operator ${expr.op}`, expr.line);
      }
    }
    case "call": {
      const args = (expr.args ?? []).map((arg) => evaluateExpr(arg, ctx));
      const name = String(expr.name).toUpperCase();
      switch (name) {
        case "ABS":
          return Math.abs(numeric(args[0] ?? 0));
        case "SQRT": {
          const value = numeric(args[0] ?? 0);
          if (value < 0) throw new StRuntimeError("SQRT of a negative value", expr.line);
          return Math.sqrt(value);
        }
        case "MIN":
          return Math.min(numeric(args[0] ?? 0), numeric(args[1] ?? 0));
        case "MAX":
          return Math.max(numeric(args[0] ?? 0), numeric(args[1] ?? 0));
        case "LIMIT": {
          const low = numeric(args[0] ?? 0);
          const high = numeric(args[2] ?? 0);
          return Math.min(high, Math.max(low, numeric(args[1] ?? 0)));
        }
        case "TRUNC":
          return Math.trunc(numeric(args[0] ?? 0));
        case "ROUND":
          return Math.round(numeric(args[0] ?? 0));
        case "REAL":
        case "DINT":
        case "INT":
        case "SINT":
          return numeric(args[0] ?? 0);
        case "BOOL":
          return truthy(args[0] ?? false);
        default:
          throw new StRuntimeError(`Unknown function "${name}"`, expr.line);
      }
    }
  }
}

function executeStatements(statements: StStmt[], ctx: StContext): void {
  for (const statement of statements) {
    ctx.consumeOp();
    switch (statement.kind) {
      case "assign":
        ctx.write(statement.target, evaluateExpr(statement.expr, ctx));
        break;
      case "call": {
        const args: StCallArg[] = statement.args.map((arg) => {
          if (arg.kind === "ref") {
            return { ref: arg.name, value: ctx.read(String(arg.name)) };
          }
          return { value: evaluateExpr(arg, ctx) };
        });
        ctx.callBlock(statement.name, args, statement.callId);
        break;
      }
      case "if": {
        let handled = false;
        for (const branch of statement.branches) {
          if (truthy(evaluateExpr(branch.cond, ctx))) {
            executeStatements(branch.body, ctx);
            handled = true;
            break;
          }
        }
        if (!handled) executeStatements(statement.elseBody, ctx);
        break;
      }
      case "for": {
        const from = numeric(evaluateExpr(statement.from, ctx));
        const to = numeric(evaluateExpr(statement.to, ctx));
        const by = statement.by ? numeric(evaluateExpr(statement.by, ctx)) : 1;
        if (by === 0) throw new StRuntimeError("FOR loop BY value cannot be zero", statement.line);
        let value = from;
        let guard = 0;
        while (by > 0 ? value <= to : value >= to) {
          guard += 1;
          if (guard > 100000) {
            throw new StRuntimeError("FOR loop exceeded 100,000 iterations", statement.line);
          }
          ctx.consumeOp();
          ctx.write(statement.variable, value);
          try {
            executeStatements(statement.body, ctx);
          } catch (error) {
            if (error instanceof BreakSignal) return;
            throw error;
          }
          value += by;
        }
        break;
      }
      case "while": {
        let guard = 0;
        while (truthy(evaluateExpr(statement.cond, ctx))) {
          guard += 1;
          if (guard > 100000) {
            throw new StRuntimeError("WHILE loop exceeded 100,000 iterations", statement.line);
          }
          ctx.consumeOp();
          try {
            executeStatements(statement.body, ctx);
          } catch (error) {
            if (error instanceof BreakSignal) return;
            throw error;
          }
        }
        break;
      }
      case "repeat": {
        let guard = 0;
        do {
          guard += 1;
          if (guard > 100000) {
            throw new StRuntimeError("REPEAT loop exceeded 100,000 iterations", statement.line);
          }
          ctx.consumeOp();
          try {
            executeStatements(statement.body, ctx);
          } catch (error) {
            if (error instanceof BreakSignal) return;
            throw error;
          }
        } while (!truthy(evaluateExpr(statement.cond, ctx)));
        break;
      }
      case "case": {
        const value = evaluateExpr(statement.expr, ctx);
        let handled = false;
        for (const entry of statement.cases) {
          for (const caseValue of entry.values) {
            if (numeric(value) === numeric(evaluateExpr(caseValue, ctx))) {
              executeStatements(entry.body, ctx);
              handled = true;
              break;
            }
          }
          if (handled) break;
        }
        if (!handled) executeStatements(statement.elseBody, ctx);
        break;
      }
      case "exit":
        throw new BreakSignal();
    }
  }
}

export function executeSt(program: StProgram, ctx: StContext): void {
  try {
    executeStatements(program.body, ctx);
  } catch (error) {
    if (error instanceof BreakSignal) return;
    throw error;
  }
}
