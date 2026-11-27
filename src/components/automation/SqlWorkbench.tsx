"use client";

import { useState } from "react";
import { Database, Play, RotateCcw } from "lucide-react";
import { runSql, type SqlResult, type SqlTable } from "@/lib/automation/sql";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SqlWorkbench({
  tables,
  initialQuery,
  samples,
  title = "SQL workbench",
  description = "Query the operations data model from the browser.",
}: {
  tables: SqlTable[];
  initialQuery: string;
  samples?: { label: string; query: string }[];
  title?: string;
  description?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<SqlResult | null>(null);

  const run = (next = query) => {
    setResult(runSql(next, tables));
  };

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-accent" />
          <div>
            <p className="text-[11px] font-semibold text-ink">{title}</p>
            <p className="mt-0.5 text-[9px] text-faint">{description}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => { setQuery(initialQuery); setResult(null); }}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="primary" size="sm" onClick={() => run()}>
            <Play className="h-3.5 w-3.5" /> Run query
          </Button>
        </div>
      </div>

      <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <div>
          <textarea
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            rows={8}
            spellCheck={false}
            className="w-full resize-y rounded-lg border border-line bg-surface p-3 font-mono text-[10px] leading-relaxed text-ink outline-none focus:border-accent/60"
          />
          {samples?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {samples.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => {
                    setQuery(sample.query);
                    run(sample.query);
                  }}
                  className="rounded border border-line bg-surface px-2 py-1 text-[9px] text-muted transition hover:border-lineStrong hover:text-ink"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-3 rounded-lg border border-line bg-surface p-2">
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Schema</p>
            <div className="mt-1 space-y-1">
              {tables.map((table) => (
                <p key={table.name} className="font-mono text-[8.5px] text-muted">
                  <span className="text-accent-bright">{table.name}</span> ({table.columns.join(", ")})
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-line bg-surface p-2">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Result</p>
            {result ? (
              <span className={cn("font-mono text-[8px]", result.error ? "text-rose" : "text-accent-bright")}>
                {result.error ? "error" : `${result.rowCount} rows · ${result.durationMs} ms`}
              </span>
            ) : (
              <span className="font-mono text-[8px] text-faint">not run</span>
            )}
          </div>
          {result?.error ? (
            <p className="mt-2 rounded border border-rose/20 bg-rose/[0.05] p-2 font-mono text-[9px] text-rose">{result.error}</p>
          ) : null}
          {result && !result.error ? (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left">
                <thead>
                  <tr className="border-b border-line bg-panel font-mono text-[8px] uppercase tracking-wider text-faint">
                    {result.columns.map((column) => (
                      <th key={column} className="px-2 py-1.5 font-normal">{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-line/60 last:border-0">
                      {row.map((value, cellIndex) => (
                        <td key={cellIndex} className="whitespace-nowrap px-2 py-1.5 font-mono text-[9px] text-muted">
                          {String(value ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {!result ? (
            <div className="flex flex-col items-center py-10 text-center">
              <Database className="h-5 w-5 text-faint" />
              <p className="mt-2 text-[10px] text-muted">Run a SELECT to inspect live operations data.</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
