"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { getInstruction, instructionCategoryColor } from "@/lib/plc/instructions";
import { parseNeutralText, rungToNeutralText, NeutralTextError } from "@/lib/plc/neutral";
import type {
  BranchNode,
  InstructionNode,
  LadderItem,
  LadderRung,
  TagDefinition,
} from "@/lib/plc/types";
import { uid } from "@/lib/plc/util";
import { cn } from "@/lib/utils";

export interface LadderViewProps {
  rungs: LadderRung[];
  tags?: TagDefinition[];
  values?: Record<string, boolean | number>;
  nodeStates?: Record<string, boolean>;
  rungStates?: Record<string, boolean>;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onEditOperand?: (node: InstructionNode, operandIndex: number, rect: DOMRect) => void;
  onAddToLane?: (branchId: string, pathIndex: number) => void;
  onAddBranchLane?: (branchId: string) => void;
  onAddToRung?: (rungId: string) => void;
  onNewRung?: () => void;
  onCommentChange?: (rungId: string, comment: string) => void;
  onReplaceItems?: (rungId: string, items: LadderItem[]) => void;
  onDeleteRung?: (rungId: string) => void;
  onDuplicateRung?: (rungId: string) => void;
  neutralMode?: boolean;
  readOnly?: boolean;
  compact?: boolean;
  className?: string;
  editing?: { nodeId: string; operandIndex: number } | null;
}

function formatLive(values: Record<string, boolean | number> | undefined, name: string) {
  if (!values || !name) return undefined;
  const value = values[name];
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(Math.abs(value) < 10 ? 2 : 1);
}

function isActive(
  values: Record<string, boolean | number> | undefined,
  name: string,
): boolean {
  if (!values || !name) return false;
  const value = values[name];
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return false;
}

function ContactGlyph({
  opcode,
  active,
}: {
  opcode: string;
  active: boolean;
}) {
  const negated = opcode === "XIO";
  const oneShot = opcode === "OSR";
  return (
    <svg
      viewBox="0 0 64 20"
      className={cn("h-5 w-16", active ? "text-accent-bright" : "text-muted")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <path d="M0 10h21M43 10h21" />
      <path d="M21 3v14M28 3v14" strokeWidth="1.8" />
      {negated ? <path d="M18.5 17.5 30.5 2.5" strokeWidth="1.6" /> : null}
      {oneShot ? <path d="M32 2l3-2v4z" fill="currentColor" stroke="none" /> : null}
    </svg>
  );
}

function CoilGlyph({ opcode, active }: { opcode: string; active: boolean }) {
  const label = opcode === "OTL" ? "L" : opcode === "OTU" ? "U" : "";
  return (
    <svg
      viewBox="0 0 64 20"
      className={cn("h-5 w-16", active ? "text-accent-bright" : "text-muted")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <path d="M0 10h18M46 10h18" />
      <path d="M20 3c6 2 6 12 0 14M44 3c-6 2-6 12 0 14" />
      {label ? (
        <text
          x="32"
          y="14"
          textAnchor="middle"
          fontSize="10"
          fontFamily="var(--font-mono)"
          fill="currentColor"
          stroke="none"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

function widthFor(opcode: string): number {
  switch (opcode) {
    case "SCP":
      return 210;
    case "TON":
    case "TOF":
    case "RTO":
    case "CTU":
    case "CTD":
      return 184;
    case "ADD":
    case "SUB":
    case "MUL":
    case "DIV":
    case "MOD":
    case "MOV":
      return 174;
    case "RES":
    case "EQU":
    case "NEQ":
    case "LES":
    case "LEQ":
    case "GRT":
    case "GEQ":
    case "LIM":
      return 158;
    default:
      return 112;
  }
}

function operandLabel(index: number, opcode: string): string {
  if (["TON", "TOF", "RTO", "CTU", "CTD"].includes(opcode)) {
    return index === 0 ? "TAG" : "PRE";
  }
  if (["OTE", "OTL", "OTU", "XIC", "XIO", "OSR", "RES"].includes(opcode)) {
    return "TAG";
  }
  return String.fromCharCode(65 + index);
}

function InstructionCell({
  node,
  active,
  editingOperand,
  values,
  selected,
  readOnly,
  onSelect,
  onEditOperand,
}: {
  node: InstructionNode;
  active: boolean;
  editingOperand?: number;
  values?: Record<string, boolean | number>;
  selected: boolean;
  readOnly?: boolean;
  onSelect: () => void;
  onEditOperand?: (operandIndex: number, rect: DOMRect) => void;
}) {
  const spec = getInstruction(node.opcode);
  const isBit = ["XIC", "XIO", "OSR", "OTE", "OTL", "OTU"].includes(node.opcode);
  const width = widthFor(node.opcode);
  const live = formatLive(values, node.operands[0] ?? "");
  const operandActive = isActive(values, node.operands[0] ?? "");

  const edit = (index: number, event: MouseEvent<HTMLElement>) => {
    if (readOnly || !onEditOperand) return;
    event.stopPropagation();
    onEditOperand(index, event.currentTarget.getBoundingClientRect());
  };

  if (isBit) {
    const isCoil = ["OTE", "OTL", "OTU"].includes(node.opcode);
    return (
      <div
        role="button"
        tabIndex={readOnly ? -1 : 0}
        title={spec ? `${node.opcode} — ${spec.label}` : node.opcode}
        data-node-id={node.id}
        onClick={onSelect}
        onDoubleClick={(event) => edit(0, event)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSelect();
        }}
        className={cn(
          "group relative h-[90px] shrink-0 rounded-lg transition",
          "hover:bg-white/[0.025]",
          selected && "bg-accent/[0.055] ring-1 ring-inset ring-accent/35",
          !readOnly && "cursor-pointer",
        )}
        style={{ width }}
      >
        <span
          className={cn(
            "absolute inset-x-0 top-[42px] h-px",
            active ? "bg-accent/80" : "bg-line",
          )}
        />
        <div className="absolute left-1/2 top-[26px] flex -translate-x-1/2 items-center justify-center">
          {isCoil ? (
            <CoilGlyph opcode={node.opcode} active={active} />
          ) : (
            <ContactGlyph opcode={node.opcode} active={active} />
          )}
        </div>
        <span
          className={cn(
            "pointer-events-none absolute left-1.5 top-1.5 font-mono text-[8px] uppercase tracking-wider",
            active ? "text-accent/70" : "text-faint/60",
          )}
        >
          {node.opcode}
        </span>
        <button
          type="button"
          data-operand-index={0}
          onClick={(event) => edit(0, event)}
          className={cn(
            "absolute inset-x-1 top-[52px] truncate rounded px-1 py-0.5 text-center font-mono text-[10.5px] transition",
            node.operands[0]
              ? active
                ? "text-accent-bright"
                : "text-ink/85 hover:bg-white/5"
              : "border border-dashed border-lineStrong text-faint",
            editingOperand === 0 && "ring-1 ring-accent/60",
          )}
          title={node.operands[0] || "Set tag"}
        >
          {node.operands[0] || "tag"}
        </button>
        <span className="pointer-events-none absolute inset-x-0 top-[70px] truncate text-center font-mono text-[8.5px]">
          {live !== undefined ? (
            <span className={cn(operandActive ? "text-accent-bright/90" : "text-faint")}>
              {live}
            </span>
          ) : null}
        </span>
      </div>
    );
  }

  const isTimer = ["TON", "TOF", "RTO"].includes(node.opcode);
  const isCounter = ["CTU", "CTD"].includes(node.opcode);
  const acc = values?.[`${node.operands[0]}.ACC`];
  const pre = values?.[`${node.operands[0]}.PRE`];
  const done = isActive(values, `${node.operands[0]}.DN`);

  return (
    <div
      role="button"
      tabIndex={readOnly ? -1 : 0}
      data-node-id={node.id}
      title={spec ? `${node.opcode} — ${spec.label}` : node.opcode}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter") onSelect();
      }}
      className={cn(
        "group relative h-[90px] shrink-0 rounded-lg transition",
        selected && "bg-accent/[0.055] ring-1 ring-inset ring-accent/35",
        !readOnly && "cursor-pointer",
      )}
      style={{ width }}
    >
      <span
        className={cn(
          "absolute inset-x-0 top-[42px] h-px",
          active ? "bg-accent/80" : "bg-line",
        )}
      />
      <div
        className={cn(
          "absolute inset-x-0.5 top-1.5 flex h-[76px] flex-col justify-center rounded-md border bg-surface/95 px-2 py-1 shadow-[0_4px_16px_-10px_rgba(0,0,0,.8)] transition",
          active ? "border-accent/45" : "border-lineStrong/80",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "font-mono text-[9px] font-semibold tracking-wide",
              instructionCategoryColor(spec?.category ?? "Bit"),
            )}
          >
            {node.opcode}
          </span>
          {isTimer || isCounter ? (
            <span className="flex items-center gap-1">
              <span
                className={cn(
                  "rounded px-1 py-px font-mono text-[7.5px]",
                  done ? "bg-accent/15 text-accent-bright" : "bg-white/[0.04] text-faint",
                )}
              >
                DN
              </span>
              {isTimer ? (
                <span
                  className={cn(
                    "rounded px-1 py-px font-mono text-[7.5px]",
                    isActive(values, `${node.operands[0]}.TT`)
                      ? "bg-amber/15 text-amber"
                      : "bg-white/[0.04] text-faint",
                  )}
                >
                  TT
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
          {node.operands.map((operand, index) => (
            <button
              key={index}
              type="button"
              data-operand-index={index}
              onClick={(event) => edit(index, event)}
              className={cn(
                "max-w-full truncate rounded px-1 font-mono text-[9px] transition",
                operand ? "bg-white/[0.045] text-ink/85 hover:bg-white/[0.09]" : "border border-dashed border-lineStrong text-faint",
                editingOperand === index && "ring-1 ring-accent/60",
              )}
              title={`${operandLabel(index, node.opcode)}: ${operand || "not set"}`}
            >
              {operand || operandLabel(index, node.opcode)}
            </button>
          ))}
        </div>
        {isTimer || isCounter ? (
          <div className="mt-1">
            <div className="flex items-center justify-between font-mono text-[7.5px] text-faint">
              <span>
                {acc !== undefined ? Math.round(Number(acc)) : 0} /{" "}
                {pre !== undefined ? Math.round(Number(pre)) : 0}
              </span>
              <span>{isTimer ? "ms" : "ct"}</span>
            </div>
            <div className="mt-0.5 h-0.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-accent/70 transition-[width] duration-100"
                style={{
                  width: `${Math.min(100, ((Number(acc) || 0) / Math.max(1, Number(pre) || 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CommentEditor({
  comment,
  onSave,
  editable,
  compact,
}: {
  comment?: string;
  onSave?: (value: string) => void;
  editable: boolean;
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(comment ?? "");

  useEffect(() => setValue(comment ?? ""), [comment]);

  if (editing && editable) {
    return (
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => {
          onSave?.(value);
          setEditing(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            onSave?.(value);
            setEditing(false);
          }
          if (event.key === "Escape") {
            setValue(comment ?? "");
            setEditing(false);
          }
        }}
        className="w-full rounded border border-accent/40 bg-surface px-2 py-1 text-[11px] text-ink outline-none"
        placeholder="Describe what this rung does..."
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => editable && setEditing(true)}
      className={cn(
        "block w-full truncate text-left text-[11px] transition",
        comment ? "text-muted hover:text-ink" : "text-faint/70 hover:text-muted",
        !editable && "cursor-default",
        compact ? "py-0" : "py-0.5",
      )}
    >
      {comment || (editable ? "Add a rung comment…" : "")}
    </button>
  );
}

function NeutralRungBar({
  items,
  onApply,
}: {
  items: LadderItem[];
  onApply: (items: LadderItem[]) => void;
}) {
  const [text, setText] = useState(() => rungToNeutralText(items));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(rungToNeutralText(items));
  }, [items]);

  const apply = () => {
    try {
      const parsed = parseNeutralText(text);
      onApply(parsed);
      setError(null);
    } catch (parseError) {
      setError(parseError instanceof NeutralTextError ? parseError.message : "Invalid neutral text");
    }
  };

  return (
    <div className="mt-1">
      <div className="flex items-center gap-2">
        <span className="font-mono text-[8px] uppercase tracking-wider text-faint">neutral</span>
        <input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          onBlur={apply}
          onKeyDown={(event) => {
            if (event.key === "Enter") apply();
            if (event.key === "Escape") setText(rungToNeutralText(items));
          }}
          spellCheck={false}
          className={cn(
            "h-7 min-w-0 flex-1 rounded border bg-[#080c14] px-2 font-mono text-[10px] text-accent-bright/90 outline-none focus:border-accent/50",
            error ? "border-rose/60" : "border-line",
          )}
        />
      </div>
      {error ? <p className="mt-1 font-mono text-[9px] text-rose">{error}</p> : null}
    </div>
  );
}

function EmptyLane({ onAdd }: { onAdd: () => void }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className="flex h-[90px] w-[132px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-lineStrong/70 text-faint transition hover:border-accent/40 hover:text-accent-bright"
    >
      <Plus className="h-3.5 w-3.5" />
      <span className="font-mono text-[9px]">add contact</span>
    </button>
  );
}

function BranchView({
  branch,
  active,
  props,
}: {
  branch: BranchNode;
  active: boolean;
  props: LadderViewProps;
}) {
  return (
    <div className="group/branch relative inline-flex shrink-0 flex-col py-1">
      <span
        className={cn(
          "absolute bottom-[46px] left-0 top-[46px] w-px",
          active ? "bg-accent/60" : "bg-lineStrong",
        )}
      />
      <span
        className={cn(
          "absolute bottom-[46px] right-0 top-[46px] w-px",
          active ? "bg-accent/60" : "bg-lineStrong",
        )}
      />
      {branch.paths.map((path, pathIndex) => (
        <div key={pathIndex} className="relative flex items-center">
          <Series items={path} {...props} />
          {path.length === 0 ? (
            <EmptyLane onAdd={() => props.onAddToLane?.(branch.id, pathIndex)} />
          ) : null}
          <span className="h-px flex-1 bg-line" />
          {!props.readOnly && branch.paths.length > 1 ? (
            <button
              type="button"
              onClick={() => props.onAddBranchLane?.(branch.id)}
              className="absolute -right-5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-surface p-0.5 text-faint hover:text-accent-bright group-hover/branch:block"
              title="Add another parallel path"
            >
              <Plus className="h-2.5 w-2.5" />
            </button>
          ) : null}
        </div>
      ))}
      <span
        className={cn(
          "absolute left-0 right-0 top-[calc(50%-1px)] h-px bg-transparent",
        )}
      />
    </div>
  );
}

function Series({ items, ...props }: LadderViewProps & { items: LadderItem[] }) {
  return (
    <div className="flex shrink-0 items-center">
      {items.map((item) =>
        item.type === "branch" ? (
          <BranchView
            key={item.id}
            branch={item}
            active={Boolean(props.nodeStates?.[item.id])}
            props={props}
          />
        ) : (
          <InstructionCell
            key={item.id}
            node={item}
            active={Boolean(props.nodeStates?.[item.id])}
            values={props.values}
            selected={props.selectedId === item.id}
            editingOperand={
              props.editing?.nodeId === item.id ? props.editing.operandIndex : undefined
            }
            readOnly={props.readOnly}
            onSelect={() => props.onSelect?.(item.id)}
            onEditOperand={(operandIndex, rect) => props.onEditOperand?.(item, operandIndex, rect)}
          />
        ),
      )}
    </div>
  );
}

export function LadderView({
  rungs,
  nodeStates,
  rungStates,
  values,
  readOnly,
  compact,
  neutralMode,
  onCommentChange,
  onReplaceItems,
  onDeleteRung,
  onDuplicateRung,
  onAddToRung,
  onAddToLane,
  onAddBranchLane,
  onNewRung,
  ...props
}: LadderViewProps) {
  if (rungs.length === 0) {
    return (
      <div className="m-4 rounded-xl border border-dashed border-lineStrong p-8 text-center">
        <p className="text-sm text-muted">No rungs yet.</p>
        <button
          onClick={() => onNewRung?.()}
          className="mt-3 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs text-accent-bright"
        >
          Add the first rung
        </button>
      </div>
    );
  }

  return (
    <div className={cn("relative min-w-0", compact ? "text-[11px]" : "", props.className)}>
      <div
        className={cn(
          "pointer-events-none absolute bottom-0 left-6 top-0 w-px",
          "bg-gradient-to-b from-line via-lineStrong to-line",
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute bottom-0 right-6 top-0 w-px",
          "bg-gradient-to-b from-line via-lineStrong to-line",
        )}
      />
      {rungs.map((rung, index) => {
        const active = Boolean(rungStates?.[rung.id]);
        return (
          <section
            key={rung.id}
            className={cn(
              "group/rung relative border-b border-line/60 last:border-b-0",
              "transition-colors hover:bg-white/[0.012]",
            )}
          >
            <div className={cn("flex items-start gap-2 pl-4 pr-3", compact ? "pt-1.5" : "pt-2.5")}>
              <span className="w-4 shrink-0 pt-px text-right font-mono text-[9px] text-faint/70">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <CommentEditor
                  comment={rung.comment}
                  editable={!readOnly}
                  compact={compact}
                  onSave={(value) => onCommentChange?.(rung.id, value)}
                />
              </div>
              {!readOnly ? (
                <div className="flex items-center gap-0.5 opacity-0 transition group-hover/rung:opacity-100">
                  <button
                    type="button"
                    onClick={() => onDuplicateRung?.(rung.id)}
                    className="rounded p-1 text-faint hover:bg-white/5 hover:text-ink"
                    title="Duplicate rung"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRung?.(rung.id)}
                    className="rounded p-1 text-faint hover:bg-rose/10 hover:text-rose"
                    title="Delete rung"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
            </div>
            {neutralMode && onReplaceItems ? (
              <div className="pl-10 pr-10">
                <NeutralRungBar
                  items={rung.items}
                  onApply={(items) => onReplaceItems(rung.id, items)}
                />
              </div>
            ) : null}
            <div className="flex items-center">
              <div className="w-6 shrink-0" />
              <span
                className={cn("h-px w-4 shrink-0", active ? "bg-accent/70" : "bg-lineStrong")}
              />
              <div className="min-w-0 flex-1 py-0.5">
                <div className="w-max min-w-full">
                  {rung.items.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddToRung?.(rung.id)}
                      className="flex h-[76px] w-full max-w-md items-center justify-center gap-2 rounded-lg border border-dashed border-lineStrong/70 text-faint transition hover:border-accent/40 hover:text-accent-bright"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px]">add instruction</span>
                    </button>
                  ) : (
                    <Series
                      items={rung.items}
                      rungs={rungs}
                      nodeStates={nodeStates}
                      values={values}
                      readOnly={readOnly}
                      selectedId={props.selectedId}
                      onSelect={props.onSelect}
                      onEditOperand={props.onEditOperand}
                      onAddToLane={onAddToLane}
                      onAddBranchLane={onAddBranchLane}
                      editing={props.editing}
                    />
                  )}
                </div>
              </div>
              <span className="h-px w-4 shrink-0 bg-lineStrong" />
              <div className="w-6 shrink-0" />
            </div>
          </section>
        );
      })}
      {!readOnly ? (
        <div className="flex justify-center border-t border-line/40 py-2">
          <button
            type="button"
            onClick={() => onNewRung?.()}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-[9px] text-muted transition hover:border-accent/30 hover:text-accent-bright"
          >
            <Plus className="h-3 w-3" /> new rung
          </button>
        </div>
      ) : null}
    </div>
  );
}
