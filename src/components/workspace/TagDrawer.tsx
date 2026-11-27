"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Box,
  Cpu,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { PLCDataType, TagDefinition } from "@/lib/plc/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const typeOptions: PLCDataType[] = ["BOOL", "DINT", "REAL", "TIMER", "COUNTER"];

function scopeMeta(scope: TagDefinition["scope"]) {
  switch (scope) {
    case "INPUT":
      return { label: "Input", icon: ArrowDownToLine, className: "text-cyan" };
    case "OUTPUT":
      return { label: "Output", icon: ArrowUpFromLine, className: "text-accent-bright" };
    case "SYSTEM":
      return { label: "System", icon: Cpu, className: "text-violet" };
    default:
      return { label: "Local", icon: Box, className: "text-amber" };
  }
}

function ValueDisplay({ tag, values }: { tag: TagDefinition; values: Record<string, boolean | number> }) {
  if (tag.dataType === "TIMER") {
    const acc = values[`${tag.name}.ACC`];
    const pre = values[`${tag.name}.PRE`];
    const done = values[`${tag.name}.DN`];
    return (
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[9px] text-muted">
          {Number(acc ?? 0).toFixed(0)}/{Number(pre ?? 0).toFixed(0)}
        </span>
        <span
          className={cn(
            "rounded px-1 py-px font-mono text-[7.5px]",
            done ? "bg-accent/15 text-accent-bright" : "bg-white/[0.04] text-faint",
          )}
        >
          DN
        </span>
      </div>
    );
  }
  if (tag.dataType === "COUNTER") {
    const acc = values[`${tag.name}.ACC`];
    const pre = values[`${tag.name}.PRE`];
    const done = values[`${tag.name}.DN`];
    return (
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[9px] text-muted">
          {Number(acc ?? 0).toFixed(0)}/{Number(pre ?? 0).toFixed(0)}
        </span>
        <span
          className={cn(
            "rounded px-1 py-px font-mono text-[7.5px]",
            done ? "bg-accent/15 text-accent-bright" : "bg-white/[0.04] text-faint",
          )}
        >
          DN
        </span>
      </div>
    );
  }
  const value = values[tag.name];
  if (value === undefined) return <span className="font-mono text-[9px] text-faint">—</span>;
  if (typeof value === "boolean") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[8px]",
          value
            ? "border-accent/25 bg-accent/10 text-accent-bright"
            : "border-line bg-white/[0.03] text-faint",
        )}
      >
        <span className={cn("h-1 w-1 rounded-full", value ? "bg-accent-bright" : "bg-faint/60")} />
        {value ? "TRUE" : "FALSE"}
      </span>
    );
  }
  return (
    <span className="font-mono text-[9px] text-ink/80">
      {Number.isInteger(value) ? value : value.toFixed(2)}
      {tag.unit ? <span className="ml-0.5 text-faint">{tag.unit}</span> : null}
    </span>
  );
}

export function TagDrawer({
  open,
  onClose,
  tags,
  values,
  onAddTag,
  onRemoveTag,
}: {
  open: boolean;
  onClose: () => void;
  tags: TagDefinition[];
  values: Record<string, boolean | number>;
  onAddTag: (tag: TagDefinition) => void;
  onRemoveTag: (name: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<PLCDataType>("BOOL");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const query = search.trim().toLowerCase();
  const filtered = tags.filter(
    (tag) =>
      !query ||
      tag.name.toLowerCase().includes(query) ||
      tag.description?.toLowerCase().includes(query),
  );
  const groups = ["INPUT", "OUTPUT", "LOCAL", "SYSTEM"].map((scope) => ({
    scope: scope as TagDefinition["scope"],
    tags: filtered.filter((tag) => tag.scope === scope),
  }));

  const add = () => {
    const trimmed = name.trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed)) {
      setError("Use letters, numbers, and underscores. Must start with a letter.");
      return;
    }
    if (tags.some((tag) => tag.name.toLowerCase() === trimmed.toLowerCase())) {
      setError("A tag with that name already exists.");
      return;
    }
    onAddTag({
      name: trimmed,
      dataType: type,
      scope: "LOCAL",
      description: "Created in the tag manager.",
    });
    setName("");
    setError(null);
    setShowForm(false);
  };

  return (
    <>
      <div className="fixed inset-0 z-[58] bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="fixed bottom-0 right-0 top-14 z-[59] flex w-full max-w-[430px] flex-col border-l border-line bg-panel shadow-[-30px_0_80px_-30px_rgba(0,0,0,.9)] animate-fade-in">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Controller tags</h2>
            <p className="mt-0.5 font-mono text-[9px] text-faint">
              {tags.length} tags · live values · Allen-Bradley Logix
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-faint hover:bg-white/5 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-line p-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tags…"
                className="h-8 w-full rounded-lg border border-line bg-surface pl-8 pr-2 text-[11px] text-ink outline-none placeholder:text-faint focus:border-accent/40"
              />
            </div>
            <Button size="sm" variant="secondary" onClick={() => setShowForm((value) => !value)}>
              <Plus className="h-3.5 w-3.5" /> New
            </Button>
          </div>
          {showForm ? (
            <div className="mt-2 rounded-lg border border-line bg-surface/70 p-2.5">
              <div className="grid grid-cols-[1fr_96px] gap-2">
                <input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError(null);
                  }}
                  placeholder="Tag_Name"
                  className="h-8 rounded-md border border-line bg-bg px-2 font-mono text-[11px] text-ink outline-none focus:border-accent/40"
                />
                <select
                  value={type}
                  onChange={(event) => setType(event.target.value as PLCDataType)}
                  className="h-8 rounded-md border border-line bg-bg px-1.5 font-mono text-[10px] text-ink outline-none"
                >
                  {typeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              {error ? <p className="mt-1 text-[10px] text-rose">{error}</p> : null}
              <div className="mt-2 flex justify-end gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="primary" onClick={add}>
                  Create tag
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin">
          {groups.map((group) =>
            group.tags.length === 0 ? null : (
              <div key={group.scope} className="mb-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                    {scopeMeta(group.scope).label}s
                  </p>
                  <span className="font-mono text-[9px] text-faint/60">{group.tags.length}</span>
                </div>
                <div className="space-y-1">
                  {group.tags.map((tag) => {
                    const meta = scopeMeta(tag.scope);
                    const Icon = meta.icon;
                    return (
                      <div
                        key={tag.name}
                        className="group flex items-center gap-2 rounded-lg border border-line bg-surface/50 px-2.5 py-2 transition hover:border-lineStrong"
                      >
                        <Icon className={cn("h-3.5 w-3.5 shrink-0", meta.className)} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-mono text-[10.5px] text-ink">{tag.name}</span>
                            {tag.readOnly ? <Lock className="h-2.5 w-2.5 shrink-0 text-faint" /> : null}
                          </div>
                          <p className="truncate text-[9px] text-faint">
                            {tag.description ?? "No description"}
                          </p>
                        </div>
                        <span className="rounded bg-white/[0.035] px-1 py-px font-mono text-[7.5px] text-faint">
                          {tag.dataType}
                        </span>
                        <ValueDisplay tag={tag} values={values} />
                        {tag.scope === "LOCAL" && !tag.readOnly ? (
                          <button
                            onClick={() => onRemoveTag(tag.name)}
                            className="hidden rounded p-1 text-faint hover:bg-rose/10 hover:text-rose group-hover:block"
                            title="Delete tag"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ),
          )}
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-faint">No tags match “{search}”.</div>
          ) : null}
        </div>

        <div className="border-t border-line bg-surface/60 px-4 py-2.5 font-mono text-[9px] text-faint">
          Inputs and outputs are provided by the problem. Local tags are editable.
        </div>
      </aside>
    </>
  );
}
