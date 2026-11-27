export type SqlValue = string | number | boolean | null;

export interface SqlTable {
  name: string;
  columns: string[];
  rows: Record<string, SqlValue>[];
}

export interface SqlResult {
  columns: string[];
  rows: SqlValue[][];
  rowCount: number;
  durationMs: number;
  error?: string;
}

function normalize(value: SqlValue): string | number {
  if (value === null) return "";
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

function compare(left: SqlValue, right: string): boolean {
  const normalizedRight = right.trim().replace(/^['"]|['"]$/g, "");
  if (typeof left === "number") {
    const number = Number(normalizedRight);
    return Number.isNaN(number) ? false : left === number;
  }
  if (typeof left === "boolean") {
    return left === (normalizedRight.toLowerCase() === "true" || normalizedRight === "1");
  }
  return String(left ?? "").toLowerCase() === normalizedRight.toLowerCase();
}

function matchesWhere(row: Record<string, SqlValue>, where?: string): boolean {
  if (!where) return true;
  const clauses = where.split(/\s+AND\s+/i);
  return clauses.every((clause) => {
    const match = clause.trim().match(/^([A-Za-z_][\w.]*)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
    if (!match) return true;
    const value = row[match[1]];
    const right = match[3].trim().replace(/^['"]|['"]$/g, "");
    if (match[2] === "=") return compare(value, right);
    if (match[2] === "!=" || match[2] === "<>") return !compare(value, right);
    const leftNumber = Number(value);
    const rightNumber = Number(right);
    if (Number.isNaN(leftNumber) || Number.isNaN(rightNumber)) return false;
    if (match[2] === ">") return leftNumber > rightNumber;
    if (match[2] === "<") return leftNumber < rightNumber;
    if (match[2] === ">=") return leftNumber >= rightNumber;
    return leftNumber <= rightNumber;
  });
}

export function runSql(query: string, tables: SqlTable[]): SqlResult {
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const source = query.replace(/--.*$/gm, "").replace(/\s+/g, " ").trim();
  const match = source.match(
    /^SELECT\s+(.+?)\s+FROM\s+([A-Za-z_]\w*)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([A-Za-z_]\w*)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i,
  );
  if (!match) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      durationMs: Number(((typeof performance !== "undefined" ? performance.now() : Date.now()) - started).toFixed(2)),
      error: "This demo supports SELECT … FROM … [WHERE …] [ORDER BY …] [LIMIT …].",
    };
  }

  const table = tables.find((item) => item.name.toLowerCase() === match[2].toLowerCase());
  if (!table) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      durationMs: Number(((typeof performance !== "undefined" ? performance.now() : Date.now()) - started).toFixed(2)),
      error: `Unknown table "${match[2]}". Available: ${tables.map((item) => item.name).join(", ")}.`,
    };
  }

  const selectedColumns =
    match[1].trim() === "*"
      ? table.columns
      : match[1]
          .split(",")
          .map((column) => column.trim())
          .filter(Boolean);

  const unknown = selectedColumns.filter((column) => !table.columns.includes(column));
  if (unknown.length) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      durationMs: Number(((typeof performance !== "undefined" ? performance.now() : Date.now()) - started).toFixed(2)),
      error: `Unknown column(s): ${unknown.join(", ")}.`,
    };
  }

  let rows = table.rows.filter((row) => matchesWhere(row, match[3]));
  if (match[4]) {
    const key = match[4];
    const direction = match[5]?.toUpperCase() === "DESC" ? -1 : 1;
    rows = [...rows].sort((a, b) => {
      const left = normalize(a[key]);
      const right = normalize(b[key]);
      if (left === right) return 0;
      return left > right ? direction : -direction;
    });
  }
  if (match[6]) rows = rows.slice(0, Math.max(0, Number(match[6])));

  return {
    columns: selectedColumns,
    rows: rows.map((row) => selectedColumns.map((column) => row[column] ?? null)),
    rowCount: rows.length,
    durationMs: Number(((typeof performance !== "undefined" ? performance.now() : Date.now()) - started).toFixed(2)),
  };
}

export const SCADA_TABLES: SqlTable[] = [
  {
    name: "tags",
    columns: ["tag", "path", "type", "value", "quality"],
    rows: [
      { tag: "Tank_Level", path: "Plant/Tank/Level", type: "REAL", value: 52.6, quality: "GOOD" },
      { tag: "Pressure", path: "Plant/Header/Pressure", type: "REAL", value: 44.7, quality: "GOOD" },
      { tag: "Temperature", path: "Plant/Header/Temperature", type: "REAL", value: 66.5, quality: "GOOD" },
      { tag: "Fill_Valve", path: "Plant/Tank/FillValve", type: "BOOL", value: false, quality: "GOOD" },
      { tag: "Drain_Pump", path: "Plant/Drain/Pump", type: "BOOL", value: false, quality: "GOOD" },
      { tag: "Conveyor_Motor", path: "Line/Main/Motor", type: "BOOL", value: true, quality: "GOOD" },
    ],
  },
  {
    name: "alarms",
    columns: ["time", "tag", "message", "severity", "acknowledged"],
    rows: [
      { time: "14:32:08", tag: "Tank_Level", message: "Buffer tank high level", severity: "warning", acknowledged: false },
      { time: "14:18:42", tag: "Drain_Pump", message: "Drain pump feedback mismatch", severity: "critical", acknowledged: false },
      { time: "13:56:11", tag: "Pressure", message: "Discharge pressure above setpoint", severity: "info", acknowledged: true },
      { time: "13:41:03", tag: "Conveyor_Motor", message: "Line 2 awaiting operator", severity: "info", acknowledged: true },
    ],
  },
  {
    name: "events",
    columns: ["time", "type", "message"],
    rows: [
      { time: "14:32:08", type: "alarm", message: "High level on buffer tank" },
      { time: "14:20:00", type: "operator", message: "Operator acknowledged line 2" },
      { time: "14:18:42", type: "alarm", message: "Drain pump feedback mismatch" },
      { time: "14:10:16", type: "system", message: "Historian checkpoint complete" },
    ],
  },
];

export const MES_TABLES: SqlTable[] = [
  {
    name: "workorders",
    columns: ["work_order", "product", "line", "target", "produced", "status", "due"],
    rows: [
      { work_order: "WO-1042", product: "Strawberry yogurt · 500 g", line: "Line 3", target: 12000, produced: 8420, status: "running", due: "14:30" },
      { work_order: "WO-1043", product: "Vanilla yogurt · 1 kg", line: "Line 2", target: 6000, produced: 0, status: "released", due: "18:00" },
      { work_order: "WO-1041", product: "Blueberry yogurt · 500 g", line: "Line 1", target: 9000, produced: 8970, status: "closed", due: "10:10" },
      { work_order: "WO-1044", product: "Plain yogurt · 2 kg", line: "Line 4", target: 4200, produced: 1180, status: "held", due: "16:45" },
    ],
  },
  {
    name: "oee",
    columns: ["line", "shift", "availability", "performance", "quality", "oee"],
    rows: [
      { line: "Line 1", shift: "A", availability: 0.94, performance: 0.96, quality: 0.976, oee: 0.88 },
      { line: "Line 2", shift: "A", availability: 0.89, performance: 0.92, quality: 0.971, oee: 0.795 },
      { line: "Line 3", shift: "A", availability: 0.91, performance: 0.94, quality: 0.963, oee: 0.824 },
      { line: "Line 4", shift: "A", availability: 0.72, performance: 0.89, quality: 0.951, oee: 0.61 },
    ],
  },
  {
    name: "quality",
    columns: ["time", "batch", "work_order", "result", "ph", "temperature"],
    rows: [
      { time: "14:26:11", batch: "B-2025-0612-03", work_order: "WO-1042", result: "pass", ph: 4.42, temperature: 6.1 },
      { time: "14:02:47", batch: "B-2025-0612-02", work_order: "WO-1042", result: "pass", ph: 4.39, temperature: 5.8 },
      { time: "13:41:20", batch: "B-2025-0612-01", work_order: "WO-1041", result: "hold", ph: 4.61, temperature: 7.4 },
      { time: "13:18:05", batch: "B-2025-0612-00", work_order: "WO-1041", result: "pass", ph: 4.44, temperature: 6.0 },
    ],
  },
  {
    name: "inventory",
    columns: ["time", "item", "quantity", "direction", "status"],
    rows: [
      { time: "14:20:02", item: "SKU-2201", quantity: 4800, direction: "issue", status: "posted" },
      { time: "14:12:38", item: "SKU-1180", quantity: 2400, direction: "issue", status: "posted" },
      { time: "14:04:19", item: "SKU-4410", quantity: 960, direction: "issue", status: "retry" },
    ],
  },
  {
    name: "work_orders",
    columns: ["work_order", "item", "line", "quantity", "status", "due"],
    rows: [
      { work_order: "WO-10482", item: "SKU-2201", line: "LINE-02", quantity: 4800, status: "released", due: "2026-11-28" },
      { work_order: "WO-10483", item: "SKU-1180", line: "LINE-01", quantity: 2400, status: "running", due: "2026-11-28" },
      { work_order: "WO-10484", item: "SKU-4410", line: "LINE-03", quantity: 960, status: "held", due: "2026-11-29" },
    ],
  },
  {
    name: "production_runs",
    columns: ["work_order", "line", "shift", "good", "scrap", "oee"],
    rows: [
      { work_order: "WO-10482", line: "LINE-02", shift: "NIGHT", good: 4210, scrap: 42, oee: 87.4 },
      { work_order: "WO-10483", line: "LINE-01", shift: "NIGHT", good: 2180, scrap: 18, oee: 92.1 },
      { work_order: "WO-10481", line: "LINE-02", shift: "DAY", good: 4660, scrap: 61, oee: 84.8 },
    ],
  },
  {
    name: "integration_log",
    columns: ["time", "system", "direction", "status", "message"],
    rows: [
      { time: "14:20:02", system: "ERP", direction: "inbound", status: "ok", message: "Work order WO-10484 released" },
      { time: "14:18:41", system: "MES", direction: "outbound", status: "ok", message: "Production confirmation posted" },
      { time: "14:10:19", system: "ERP", direction: "inbound", status: "retry", message: "Inventory delta queued" },
    ],
  },
];
