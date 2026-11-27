"use client";

import { useState } from "react";
import { Play, RotateCcw, Terminal } from "lucide-react";
import { runPythonScript, type ScriptValue } from "@/lib/automation/python";
import { Button } from "@/components/ui/button";

export function PythonWorkbench({
  initialCode,
  tags,
  onTagsChange,
  title = "Python scripting",
}: {
  initialCode: string;
  tags: Record<string, ScriptValue>;
  onTagsChange?: (tags: Record<string, ScriptValue>) => void;
  title?: string;
}) {
  const [code, setCode] = useState(initialCode);
  const [logs, setLogs] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [nextTags, setNextTags] = useState<Record<string, ScriptValue>>(tags);

  const run = () => {
    const result = runPythonScript(code, { ...tags, ...nextTags });
    setLogs(result.logs);
    setErrors(result.errors);
    setNextTags(result.tags);
    onTagsChange?.(result.tags);
  };

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-accent" />
          <div>
            <p className="text-[11px] font-semibold text-ink">{title}</p>
            <p className="mt-0.5 text-[9px] text-faint">Tag reads, writes, conditions, and operator messages.</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => { setCode(initialCode); setLogs([]); setErrors([]); setNextTags(tags); }}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="primary" size="sm" onClick={run}>
            <Play className="h-3.5 w-3.5" /> Run script
          </Button>
        </div>
      </div>
      <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)]">
        <textarea
          value={code}
          onChange={(event) => setCode(event.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full resize-y rounded-lg border border-line bg-surface p-3 font-mono text-[10px] leading-relaxed text-ink outline-none focus:border-accent/60"
        />
        <div className="min-w-0 rounded-lg border border-line bg-surface p-2">
          <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Runtime output</p>
          <div className="mt-1.5 max-h-40 overflow-y-auto font-mono text-[8.5px] leading-relaxed text-muted scrollbar-thin">
            {logs.length ? logs.map((line, index) => <p key={index}>{line}</p>) : <p className="text-faint">No output yet.</p>}
            {errors.map((line, index) => <p key={`err-${index}`} className="text-rose">{line}</p>)}
          </div>
          <p className="mt-2 border-t border-line pt-2 font-mono text-[8px] uppercase tracking-wider text-faint">Updated tags</p>
          <div className="mt-1 max-h-28 overflow-y-auto font-mono text-[8.5px] text-muted scrollbar-thin">
            {Object.entries(nextTags).map(([tag, value]) => (
              <p key={tag} className="flex justify-between gap-2"><span>{tag}</span><span className="text-ink">{typeof value === "number" ? Number(value.toFixed(2)).toString() : String(value)}</span></p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
