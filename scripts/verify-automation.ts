import { runPythonScript } from "../src/lib/automation/python";
import { MES_TABLES, SCADA_TABLES, runSql, type SqlResult } from "../src/lib/automation/sql";

let failures = 0;

function pass(label: string) {
  console.log(`PASS  ${label}`);
}

function fail(label: string, detail: string) {
  failures += 1;
  console.error(`FAIL  ${label} · ${detail}`);
}

function expectQuery(label: string, query: string, tables: typeof SCADA_TABLES, expectedRows: number) {
  const result: SqlResult = runSql(query, tables);
  if (result.error) return fail(label, result.error);
  if (result.rowCount !== expectedRows) return fail(label, `expected ${expectedRows} rows, got ${result.rowCount}`);
  pass(`${label} · ${result.rowCount} row(s), ${result.durationMs} ms`);
}

expectQuery(
  "SCADA active alarms",
  "SELECT time, tag, message, severity FROM alarms WHERE acknowledged = false ORDER BY time DESC",
  SCADA_TABLES,
  2,
);

expectQuery(
  "SCADA tag inventory",
  "SELECT tag, path, type, value, quality FROM tags ORDER BY tag ASC",
  SCADA_TABLES,
  6,
);

expectQuery(
  "MES work order queue",
  "SELECT work_order, product, line, produced, target, status FROM workorders ORDER BY status DESC",
  MES_TABLES,
  4,
);

expectQuery(
  "MES OEE by line",
  "SELECT line, shift, availability, performance, quality, oee FROM oee ORDER BY line ASC",
  MES_TABLES,
  4,
);

expectQuery(
  "MES quality history",
  "SELECT time, batch, work_order, result, ph, temperature FROM quality ORDER BY time DESC",
  MES_TABLES,
  4,
);

const invalid = runSql("SELECT * FROM missing", MES_TABLES);
if (invalid.error?.includes("Unknown table")) pass("SQL rejects unknown table");
else fail("SQL rejects unknown table", invalid.error ?? "query unexpectedly succeeded");

const script = `level = tag("Tank_Level")
if level < 40:
    set_tag("Fill_Valve", True)
    log(f"Fill opened at {level:.1f}%")
else:
    set_tag("Fill_Valve", False)
    log(f"Level {level:.1f}% is inside the deadband")

if level > 78:
    set_tag("Drain_Pump", True)
else:
    set_tag("Drain_Pump", False)`;

const low = runPythonScript(script, { Tank_Level: 35, Fill_Valve: false, Drain_Pump: false });
if (low.errors.length) fail("Python low-level branch", low.errors.join("; "));
else if (low.tags.Fill_Valve !== true || low.tags.Drain_Pump !== false) {
  fail("Python low-level branch", `unexpected tags ${JSON.stringify(low.tags)}`);
} else if (!low.logs.includes("Fill opened at 35.0%")) {
  fail("Python low-level branch", `unexpected logs ${JSON.stringify(low.logs)}`);
} else pass("Python low-level branch");

const high = runPythonScript(script, { Tank_Level: 82, Fill_Valve: true, Drain_Pump: false });
if (high.errors.length) fail("Python high-level branch", high.errors.join("; "));
else if (high.tags.Fill_Valve !== false || high.tags.Drain_Pump !== true) {
  fail("Python high-level branch", `unexpected tags ${JSON.stringify(high.tags)}`);
} else pass("Python high-level branch");

const broken = runPythonScript('set_tag("X", missing)', { X: false });
if (!broken.errors.length) fail("Python reports unresolved values", "no error returned");
else pass("Python reports unresolved values");

if (failures) process.exit(1);
console.log("All automation workbench examples pass.");
