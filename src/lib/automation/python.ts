export type ScriptValue = boolean | number | string;

export interface PythonRunResult {
  logs: string[];
  tags: Record<string, ScriptValue>;
  errors: string[];
}

interface SourceLine {
  indent: number;
  text: string;
}

function parseLines(source: string): SourceLine[] {
  return source
    .split(/\r?\n/)
    .map((raw) => {
      const clean = raw.replace(/#.*$/, "").trimEnd();
      return { indent: raw.length - raw.trimStart().length, text: clean.trim() };
    })
    .filter((line) => line.text.length > 0);
}

function numberOrBoolean(value: string): ScriptValue | undefined {
  const upper = value.trim().toUpperCase();
  if (upper === "TRUE") return true;
  if (upper === "FALSE") return false;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function blockEnd(lines: SourceLine[], start: number, parentIndent: number): number {
  let index = start;
  while (index < lines.length && lines[index].indent > parentIndent) index += 1;
  return index;
}

function formatValue(value: ScriptValue, format?: string): string {
  if (typeof value === "number") {
    if (format?.endsWith("f")) {
      const decimals = Number(format.slice(0, -1).replace(".", "")) || 0;
      return value.toFixed(decimals);
    }
    return Number.isInteger(value) ? String(value) : String(value);
  }
  return String(value);
}

function interpolate(template: string, env: Map<string, ScriptValue>): string {
  return template.replace(/\{([^}:]+)(?::([^}]+))?\}/g, (_match, name: string, format?: string) => {
    const value = env.get(name.trim());
    return value === undefined ? `{${name}}` : formatValue(value, format);
  });
}

function readValue(source: string, env: Map<string, ScriptValue>, tags: Record<string, ScriptValue>): ScriptValue | undefined {
  const value = source.trim();
  const literal = numberOrBoolean(value);
  if (literal !== undefined) return literal;
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  const tagMatch = value.match(/^tag\(\s*["']([^"']+)["']\s*\)$/i);
  if (tagMatch) return tags[tagMatch[1]];
  return env.get(value);
}

function evaluateCondition(source: string, env: Map<string, ScriptValue>, tags: Record<string, ScriptValue>): boolean {
  const match = source.match(/^(.+?)\s*(<=|>=|==|!=|<|>)\s*(.+)$/);
  if (!match) return false;
  const left = readValue(match[1], env, tags);
  const right = readValue(match[3], env, tags);
  if (left === undefined || right === undefined) return false;
  const a = typeof left === "string" ? left : Number(left);
  const b = typeof right === "string" ? right : Number(right);
  switch (match[2]) {
    case "<":
      return a < b;
    case ">":
      return a > b;
    case "<=":
      return a <= b;
    case ">=":
      return a >= b;
    case "==":
      return a === b;
    case "!=":
      return a !== b;
    default:
      return false;
  }
}

function runBlock(
  lines: SourceLine[],
  start: number,
  depth: number,
  env: Map<string, ScriptValue>,
  tags: Record<string, ScriptValue>,
  logs: string[],
  errors: string[],
): number {
  let index = start;
  while (index < lines.length && lines[index].indent >= depth) {
    const line = lines[index];
    if (line.indent > depth) {
      index += 1;
      continue;
    }

    if (/^if\s+.+:$/.test(line.text)) {
      const condition = line.text.slice(3, -1).trim();
      const bodyStart = index + 1;
      const bodyEnd = blockEnd(lines, bodyStart, line.indent);
      if (evaluateCondition(condition, env, tags) && bodyStart < bodyEnd) {
        runBlock(lines, bodyStart, lines[bodyStart].indent, env, tags, logs, errors);
      }
      index = bodyEnd;
      if (index < lines.length && lines[index].indent === line.indent && lines[index].text === "else:") {
        const elseStart = index + 1;
        const elseEnd = blockEnd(lines, elseStart, line.indent);
        if (!evaluateCondition(condition, env, tags) && elseStart < elseEnd) {
          runBlock(lines, elseStart, lines[elseStart].indent, env, tags, logs, errors);
        }
        index = elseEnd;
      }
      continue;
    }

    const assignment = line.text.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignment) {
      const value = readValue(assignment[2], env, tags);
      if (value === undefined) errors.push(`line ${index + 1}: cannot evaluate "${assignment[2]}"`);
      else env.set(assignment[1], value);
      index += 1;
      continue;
    }

    const setTag = line.text.match(/^set_tag\(\s*["']([^"']+)["']\s*,\s*(.+?)\s*\)$/i);
    if (setTag) {
      const value = readValue(setTag[2], env, tags);
      if (value === undefined) errors.push(`line ${index + 1}: cannot evaluate tag value "${setTag[2]}"`);
      else {
        tags[setTag[1]] = value;
        logs.push(`set ${setTag[1]} = ${String(value)}`);
      }
      index += 1;
      continue;
    }

    const logLine = line.text.match(/^log\(\s*f?["'](.*)["']\s*\)$/i);
    if (logLine) {
      logs.push(line.text.includes('f"') || line.text.includes("f'") ? interpolate(logLine[1], env) : logLine[1]);
      index += 1;
      continue;
    }

    if (line.text === "else:") {
      index += 1;
      continue;
    }

    errors.push(`line ${index + 1}: unsupported statement`);
    index += 1;
  }
  return index;
}

export function runPythonScript(source: string, initialTags: Record<string, ScriptValue>): PythonRunResult {
  const tags = { ...initialTags };
  const logs: string[] = [];
  const errors: string[] = [];
  const lines = parseLines(source);
  if (lines.length) runBlock(lines, 0, lines[0].indent, new Map(), tags, logs, errors);
  return { logs, tags, errors };
}
