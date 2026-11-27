"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CornerDownLeft,
  GitBranch,
  Plus,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  INSTRUCTIONS,
  INSTRUCTION_CATEGORIES,
  instructionCategoryColor,
} from "@/lib/plc/instructions";
import {
  addBranchLane,
  addRung,
  countInstructionsInRungs,
  deleteItem,
  duplicateRung,
  findItem,
  insertAfter,
  insertInRung,
  insertIntoBranchLane,
  removeRung,
  replaceRungItems,
  setRungComment,
  updateInstruction,
  wrapInBranch,
} from "@/lib/plc/ladder-editing";
import type {
  InstructionNode,
  LadderItem,
  LadderRung,
  OperandKind,
  PLCDataType,
  TagDefinition,
} from "@/lib/plc/types";
import { uid } from "@/lib/plc/util";
import { cn, formatNumber } from "@/lib/utils";
import { LadderView } from "./LadderView";

export interface LadderEditorProps {
  rungs: LadderRung[];
  tags: TagDefinition[];
  values?: Record<string, boolean | number>;
  nodeStates?: Record<string, boolean>;
  rungStates?: Record<string, boolean>;
  onChange: (next: LadderRung[]) => void;
  onAddTag?: (tag: TagDefinition) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onRun?: () => void;
  readOnly?: boolean;
  neutralDefault?: boolean;
  className?: string;
}

interface EditState {
  nodeId: string;
  operandIndex: number;
  rect: DOMRect;
}

interface Suggestion {
  value: string;
  type: PLCDataType;
  detail: string;
  live?: string;
}

function formatLiveValue(value: boolean | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function suggestionsFor(
  tags: TagDefinition[],
  kind: OperandKind,
  values: Record<string, boolean | number> | undefined,
): Suggestion[] {
  if (kind === "number") return [];
  const result: Suggestion[] = [];
  for (const tag of tags) {
    const allowed =
      kind === "boolTag"
        ? tag.dataType === "BOOL"
        : kind === "timerTag"
          ? tag.dataType === "TIMER"
          : kind === "counterTag"
            ? tag.dataType === "COUNTER"
            : kind === "anyTag"
              ? tag.dataType === "TIMER" || tag.dataType === "COUNTER"
              : kind === "destination"
                ? ["SINT", "INT", "DINT", "REAL"].includes(tag.dataType)
                : ["BOOL", "SINT", "INT", "DINT", "REAL"].includes(tag.dataType);
    if (allowed) {
      result.push({
        value: tag.name,
        type: tag.dataType,
        detail: tag.description ?? tag.scope.toLowerCase(),
        live: formatLiveValue(values?.[tag.name]),
      });
    }
  }

  const props: { suffix: string; type: PLCDataType; detail: string }[] = [];
  for (const tag of tags) {
    if (tag.dataType === "TIMER") {
      for (const prop of ["PRE", "ACC"]) {
        props.push({ suffix: `${tag.name}.${prop}`, type: "DINT", detail: "timer property" });
      }
      for (const prop of ["EN", "TT", "DN"]) {
        props.push({ suffix: `${tag.name}.${prop}`, type: "BOOL", detail: "timer property" });
      }
    }
    if (tag.dataType === "COUNTER") {
      for (const prop of ["PRE", "ACC"]) {
        props.push({ suffix: `${tag.name}.${prop}`, type: "DINT", detail: "counter property" });
      }
      for (const prop of ["CU", "CD", "DN", "OV", "UN"]) {
        props.push({ suffix: `${tag.name}.${prop}`, type: "BOOL", detail: "counter property" });
      }
    }
  }
  for (const prop of props) {
    const allowed =
      kind === "boolTag"
        ? prop.type === "BOOL"
        : kind === "destination"
          ? prop.type !== "BOOL"
          : true;
    if (!allowed) continue;
    result.push({
      value: prop.suffix,
      type: prop.type,
      detail: prop.detail,
      live: formatLiveValue(values?.[prop.suffix]),
    });
  }
  return result;
}

function typeForKind(kind: OperandKind): PLCDataType {
  switch (kind) {
    case "boolTag":
      return "BOOL";
    case "timerTag":
      return "TIMER";
    case "counterTag":
      return "COUNTER";
    default:
      return "DINT";
  }
}

function OperandPopover({
  node,
  operandIndex,
  rect,
  tags,
  values,
  onCommit,
  onClose,
  onCreateTag,
}: {
  node: InstructionNode;
  operandIndex: number;
  rect: DOMRect;
  tags: TagDefinition[];
  values?: Record<string, boolean | number>;
  onCommit: (value: string) => void;
  onClose: () => void;
  onCreateTag: (tag: TagDefinition) => void;
}) {
  const spec = INSTRUCTIONS[node.opcode];
  const operandSpec = spec?.operands[operandIndex];
  const kind = operandSpec?.kind ?? "tagOrNumber";
  const [value, setValue] = useState(node.operands[operandIndex] ?? "");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(() => {
    const all = suggestionsFor(tags, kind, values);
    const query = value.trim().toUpperCase();
    if (!query) return all.slice(0, 40);
    const matches = all
      .filter((suggestion) => suggestion.value.toUpperCase().includes(query))
      .sort((a, b) => {
        const aStarts = a.value.toUpperCase().startsWith(query) ? 0 : 1;
        const bStarts = b.value.toUpperCase().startsWith(query) ? 0 : 1;
        return aStarts - bStarts || a.value.localeCompare(b.value);
      });
    return matches.slice(0, 40);
  }, [tags, kind, values, value]);

  useEffect(() => {
    setActive(0);
  }, [value]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
    return () => window.clearTimeout(timer);
  }, []);

  const commit = (next = value) => {
    onCommit(next.trim());
    onClose();
  };

  const query = value.trim();
  const exists = tags.some((tag) => tag.name.toLowerCase() === query.toLowerCase());
  const canCreate =
    query.length > 0 &&
    !exists &&
    kind !== "number" &&
    !/^\d+(\.\d+)?$/.test(query) &&
    !query.includes(".") &&
    kind !== "anyTag";

  const width = 320;
  const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 12));
  const estimatedHeight = 270;
  const openAbove = rect.bottom + estimatedHeight > window.innerHeight && rect.top > estimatedHeight;
  const top = openAbove ? rect.top - estimatedHeight - 8 : rect.bottom + 8;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[65]" onClick={onClose} />
      <div
        className="fixed z-[70] overflow-hidden rounded-xl border border-lineStrong bg-panel shadow-[0_30px_90px_-20px_rgba(0,0,0,.95)] animate-fade-up"
        style={{ left, top, width }}
      >
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] text-accent-bright">
              {node.opcode}
            </span>
            <span className="text-[11px] text-muted">{operandSpec?.name ?? "Operand"}</span>
          </div>
          <span className="font-mono text-[9px] text-faint">
            {kind === "number" ? "number" : "tag"}
          </span>
        </div>
        <div className="p-2.5">
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((current) => Math.min(suggestions.length - 1, current + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((current) => Math.max(0, current - 1));
              } else if (event.key === "Enter" || (event.key === "Tab" && kind !== "number")) {
                event.preventDefault();
                if (suggestions[active] && value !== suggestions[active].value) {
                  commit(suggestions[active].value);
                } else {
                  commit();
                }
              }
            }}
            placeholder={operandSpec?.placeholder ?? "Tag or value"}
            spellCheck={false}
            className="h-9 w-full rounded-lg border border-accent/40 bg-[#080c14] px-2.5 font-mono text-xs text-ink outline-none placeholder:text-faint"
          />
          {suggestions.length > 0 ? (
            <div className="mt-2 max-h-[180px] overflow-y-auto rounded-lg border border-line bg-surface/60 p-1 scrollbar-thin">
              {suggestions.map((suggestion, index) => (
                <button
                  key={suggestion.value}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => commit(suggestion.value)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition",
                    active === index ? "bg-accent/10" : "hover:bg-white/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[10.5px]",
                      active === index ? "text-accent-bright" : "text-ink/85",
                    )}
                  >
                    {suggestion.value}
                  </span>
                  <span className="ml-auto rounded bg-white/[0.04] px-1 py-px font-mono text-[8px] text-faint">
                    {suggestion.type}
                  </span>
                  {suggestion.live !== undefined ? (
                    <span
                      className={cn(
                        "font-mono text-[9px]",
                        suggestion.live === "TRUE" ? "text-accent-bright" : "text-faint",
                      )}
                    >
                      {suggestion.live}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
          {canCreate ? (
            <button
              onClick={() => {
                const tag: TagDefinition = {
                  name: query,
                  dataType: typeForKind(kind),
                  scope: "LOCAL",
                  description: "Created from the ladder editor.",
                };
                onCreateTag(tag);
                commit(query);
              }}
              className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-accent/30 bg-accent/[0.04] px-2.5 py-2 text-left transition hover:bg-accent/[0.08]"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-bright" />
              <span className="text-[11px] text-muted">
                Create <span className="font-mono text-ink">{query}</span> as{" "}
                <span className="font-mono text-accent-bright">{typeForKind(kind)}</span>
              </span>
            </button>
          ) : null}
        </div>
        <div className="flex items-center justify-between border-t border-line bg-surface/50 px-3 py-1.5 text-[9px] text-faint">
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-2.5 w-2.5" /> enter to set
          </span>
          <span>esc to cancel</span>
        </div>
      </div>
    </>,
    document.body,
  );
}

export function LadderEditor({
  rungs,
  tags,
  values,
  nodeStates,
  rungStates,
  onChange,
  onAddTag,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onRun,
  readOnly,
  neutralDefault,
  className,
}: LadderEditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditState | null>(null);
  const [neutralMode, setNeutralMode] = useState(Boolean(neutralDefault));
  const [mnemonic, setMnemonic] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const mnemonicRef = useRef("");
  const mnemonicTimer = useRef<number | null>(null);

  const selectedItem = useMemo(
    () => (selectedId ? findItem(rungs.flatMap((rung) => rung.items), selectedId) : undefined),
    [rungs, selectedId],
  );

  const instructionsCount = countInstructionsInRungs(rungs);

  const focusOperand = (nodeId: string, operandIndex = 0) => {
    window.setTimeout(() => {
      const element = containerRef.current?.querySelector(
        `[data-node-id="${nodeId}"] [data-operand-index="${operandIndex}"]`,
      );
      if (element instanceof HTMLElement) {
        setEditing({
          nodeId,
          operandIndex,
          rect: element.getBoundingClientRect(),
        });
      }
    }, 60);
  };

  const insert = (opcode: string) => {
    const spec = INSTRUCTIONS[opcode];
    if (!spec) return;
    const node: InstructionNode = {
      id: uid("ins"),
      type: "instruction",
      opcode,
      operands: spec.operands.map(() => ""),
    };
    onChange(insertAfter(rungs, selectedId, node));
    setSelectedId(node.id);
    if (spec.operands.length > 0) focusOperand(node.id, 0);
  };

  const insertXic = (target: "lane" | "rung", branchId?: string, pathIndex?: number, rungId?: string) => {
    const node: InstructionNode = {
      id: uid("ins"),
      type: "instruction",
      opcode: "XIC",
      operands: [""],
    };
    if (target === "lane" && branchId) {
      onChange(insertIntoBranchLane(rungs, branchId, pathIndex ?? 0, node));
    } else if (rungId) {
      onChange(insertInRung(rungs, rungId, node));
    } else {
      onChange(insertAfter(rungs, selectedId, node));
    }
    setSelectedId(node.id);
    focusOperand(node.id, 0);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    onChange(deleteItem(rungs, selectedId));
    setSelectedId(null);
    setEditing(null);
  };

  const branchSelected = () => {
    if (!selectedId) {
      const branch: LadderItem = { id: uid("br"), type: "branch", paths: [[], []] };
      onChange(insertAfter(rungs, null, branch));
      return;
    }
    if (selectedItem?.type === "branch") {
      onChange(addBranchLane(rungs, selectedId));
      return;
    }
    onChange(wrapInBranch(rungs, selectedId));
  };

  const handleCreateTag = (tag: TagDefinition) => {
    if (!tags.some((item) => item.name === tag.name)) onAddTag?.(tag);
  };

  useEffect(() => {
    if (!editing) return;
    const node = findItem(rungs.flatMap((rung) => rung.items), editing.nodeId);
    if (!node) setEditing(null);
  }, [editing, rungs]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (readOnly) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) onRedo?.();
        else onUndo?.();
        return;
      }
      if (mod && event.key.toLowerCase() === "y") {
        event.preventDefault();
        onRedo?.();
        return;
      }
      if (mod && event.key === "Enter") {
        event.preventDefault();
        onRun?.();
        return;
      }
      if (event.key === "Escape") {
        setSelectedId(null);
        setEditing(null);
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (selectedId) {
          event.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (event.key === "Enter" && selectedId) {
        event.preventDefault();
        focusOperand(selectedId, 0);
        return;
      }
      if (mod || event.altKey) return;
      if (!/^[a-zA-Z]$/.test(event.key)) return;

      if (!selectedId) {
        if (event.key.toLowerCase() === "r") {
          event.preventDefault();
          onChange(addRung(rungs));
          return;
        }
        if (event.key.toLowerCase() === "b") {
          event.preventDefault();
          branchSelected();
          return;
        }
        return;
      }

      if (event.key.toLowerCase() === "b") {
        event.preventDefault();
        branchSelected();
        return;
      }

      const next = `${mnemonicRef.current}${event.key.toUpperCase()}`;
      const exact = Object.keys(INSTRUCTIONS).find((opcode) => opcode === next);
      if (exact) {
        event.preventDefault();
        mnemonicRef.current = "";
        setMnemonic("");
        if (mnemonicTimer.current) window.clearTimeout(mnemonicTimer.current);
        insert(exact);
        return;
      }
      const isPrefix = Object.keys(INSTRUCTIONS).some((opcode) => opcode.startsWith(next));
      if (isPrefix) {
        event.preventDefault();
        mnemonicRef.current = next;
        setMnemonic(next);
        if (mnemonicTimer.current) window.clearTimeout(mnemonicTimer.current);
        mnemonicTimer.current = window.setTimeout(() => {
          mnemonicRef.current = "";
          setMnemonic("");
        }, 900);
      } else {
        mnemonicRef.current = "";
        setMnemonic("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const node = editing
    ? (findItem(rungs.flatMap((rung) => rung.items), editing.nodeId) as InstructionNode | undefined)
    : undefined;
  const editingNode = node?.type === "instruction" ? node : undefined;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-[#090d15]",
        className,
      )}
    >
      {!readOnly ? (
        <div className="shrink-0 border-b border-line bg-surface/70">
          <div className="flex w-full min-w-0 items-center gap-2 px-2.5 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar [mask-image:linear-gradient(to_right,black_88%,transparent)]">
              <button
                onClick={() => onChange(addRung(rungs))}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-accent/25 bg-accent/10 px-2 font-mono text-[9px] text-accent-bright transition hover:bg-accent/15"
                title="Add rung (R)"
              >
                <Plus className="h-3 w-3" /> Rung
              </button>
              <span className="h-4 w-px shrink-0 bg-line" />
              {INSTRUCTION_CATEGORIES.filter((category) => category !== "Program").map(
                (category) => (
                  <div key={category} className="flex shrink-0 items-center gap-1">
                    <span className="px-0.5 font-mono text-[8px] uppercase tracking-wider text-faint">
                      {category}
                    </span>
                    {Object.values(INSTRUCTIONS)
                      .filter((spec) => spec.category === category)
                      .map((spec) => (
                        <button
                          key={spec.opcode}
                          onClick={() => insert(spec.opcode)}
                          title={`${spec.opcode} — ${spec.label}. ${spec.description}`}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-1.5 font-mono text-[9px] text-muted transition hover:border-lineStrong hover:text-ink"
                        >
                          <span
                            className={cn(
                              "h-1 w-1 rounded-full bg-current",
                              instructionCategoryColor(spec.category),
                            )}
                          />
                          {spec.opcode}
                        </button>
                      ))}
                    <span className="h-4 w-px shrink-0 bg-line" />
                  </div>
                ),
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 border-l border-line pl-2">
              {selectedId ? (
                <>
                  <button
                    onClick={branchSelected}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-violet/25 bg-violet/10 px-2 font-mono text-[9px] text-violet transition hover:bg-violet/15"
                    title="Add a parallel branch around the selected element (B)"
                  >
                    <GitBranch className="h-3 w-3" /> Branch
                  </button>
                  <button
                    onClick={deleteSelected}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-rose/20 bg-rose/5 px-2 font-mono text-[9px] text-rose transition hover:bg-rose/10"
                    title="Delete selected element (Del)"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </>
              ) : null}
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className="rounded p-1.5 text-faint transition hover:bg-white/5 hover:text-ink disabled:opacity-30"
                title="Undo (Ctrl/Cmd+Z)"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onRedo}
                disabled={!canRedo}
                className="rounded p-1.5 text-faint transition hover:bg-white/5 hover:text-ink disabled:opacity-30"
                title="Redo (Ctrl/Cmd+Shift+Z)"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setNeutralMode((value) => !value)}
                className={cn(
                  "rounded-md border px-2 py-1 font-mono text-[9px] transition",
                  neutralMode
                    ? "border-accent/30 bg-accent/10 text-accent-bright"
                    : "border-line bg-panel text-faint hover:text-ink",
                )}
                title="Toggle Allen-Bradley neutral text view"
              >
                Neutral
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line/60 px-3 py-1 font-mono text-[8.5px] text-faint/80">
            <span className="truncate">
              Click any tag to edit · R new rung · B branch · type XIC / TON / EQU to insert
            </span>
            <span className="shrink-0 pl-3">
              {mnemonic ? (
                <span className="text-accent-bright">mnemonic: {mnemonic}</span>
              ) : (
                `${formatNumber(instructionsCount)} instructions`
              )}
            </span>
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
        <LadderView
          rungs={rungs}
          tags={tags}
          values={values}
          nodeStates={nodeStates}
          rungStates={rungStates}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onEditOperand={(instruction, operandIndex, rect) =>
            setEditing({ nodeId: instruction.id, operandIndex, rect })
          }
          onAddToLane={(branchId, pathIndex) => insertXic("lane", branchId, pathIndex)}
          onAddBranchLane={(branchId) => onChange(addBranchLane(rungs, branchId))}
          onAddToRung={(rungId) => insertXic("rung", undefined, undefined, rungId)}
          onNewRung={() => onChange(addRung(rungs))}
          onCommentChange={(rungId, comment) => onChange(setRungComment(rungs, rungId, comment))}
          onReplaceItems={(rungId, items) => onChange(replaceRungItems(rungs, rungId, items))}
          onDeleteRung={(rungId) => onChange(removeRung(rungs, rungId))}
          onDuplicateRung={(rungId) => onChange(duplicateRung(rungs, rungId))}
          neutralMode={neutralMode}
          readOnly={readOnly}
          editing={editing ? { nodeId: editing.nodeId, operandIndex: editing.operandIndex } : null}
        />
      </div>

      {editing && editingNode ? (
        <OperandPopover
          node={editingNode}
          operandIndex={editing.operandIndex}
          rect={editing.rect}
          tags={tags}
          values={values}
          onClose={() => setEditing(null)}
          onCreateTag={handleCreateTag}
          onCommit={(value) => {
            const operands = [...editingNode.operands];
            while (operands.length <= editing.operandIndex) operands.push("");
            operands[editing.operandIndex] = value;
            onChange(updateInstruction(rungs, editingNode.id, { operands }));
          }}
        />
      ) : null}
    </div>
  );
}
