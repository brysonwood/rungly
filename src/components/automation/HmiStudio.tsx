"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CircleGauge,
  Code2,
  Eye,
  Gauge,
  Monitor,
  MousePointer2,
  Play,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Square,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type WidgetKind = "tank" | "gauge" | "numeric" | "button" | "alarm" | "trend";
type ScriptEvent = "OnPress" | "OnOpen" | "OnAlarm";
type EngineeringTab = "script" | "vision";

interface VisionIssue {
  severity: "pass" | "warn" | "fail";
  message: string;
}

interface HmiWidget {
  id: string;
  kind: WidgetKind;
  label: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  event?: ScriptEvent;
  script?: string;
}

const TAG_OPTIONS = [
  { name: "Tank_Level", unit: "%", min: 0, max: 100 },
  { name: "Fill_Valve", unit: "", min: 0, max: 1 },
  { name: "Drain_Pump", unit: "", min: 0, max: 1 },
  { name: "Conveyor_Motor", unit: "", min: 0, max: 1 },
  { name: "Alarm_Stack", unit: "", min: 0, max: 1 },
  { name: "Temperature", unit: "°C", min: 0, max: 120 },
  { name: "Pressure", unit: "psi", min: 0, max: 100 },
];

const PALETTE: { kind: WidgetKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { kind: "tank", label: "Tank", icon: Gauge },
  { kind: "gauge", label: "Gauge", icon: CircleGauge },
  { kind: "numeric", label: "Numeric", icon: Square },
  { kind: "button", label: "Button", icon: MousePointer2 },
  { kind: "alarm", label: "Alarm banner", icon: AlertTriangle },
  { kind: "trend", label: "Trend", icon: TrendingUp },
];

const DEFAULT_WIDGETS: HmiWidget[] = [
  { id: "w1", kind: "tank", label: "Buffer tank", tag: "Tank_Level", x: 56, y: 78, w: 190, h: 250, color: "#6577B3", event: "OnPress", script: 'SetTag("Fill_Valve", TRUE);\nLog("Fill command sent from tank faceplate");' },
  { id: "w2", kind: "gauge", label: "Discharge pressure", tag: "Pressure", x: 292, y: 78, w: 180, h: 130, color: "#8A72C0" },
  { id: "w3", kind: "numeric", label: "Temperature", tag: "Temperature", x: 510, y: 78, w: 170, h: 90, color: "#1c1b18" },
  {
    id: "w4",
    kind: "alarm",
    label: "Line alarm",
    tag: "Alarm_Stack",
    x: 56,
    y: 356,
    w: 620,
    h: 64,
    color: "#B45F78",
    event: "OnAlarm",
    script: 'Log("Alarm banner evaluated");\nShowScreen("Alarm detail");',
  },
  { id: "w5", kind: "trend", label: "Level trend", tag: "Tank_Level", x: 292, y: 236, w: 388, h: 94, color: "#7C60B2" },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function HmiStudio() {
  const { toast } = useToast();
  const [widgets, setWidgets] = useState<HmiWidget[]>(DEFAULT_WIDGETS);
  const [selectedId, setSelectedId] = useState("w1");
  const [preview, setPreview] = useState(false);
  const [engineeringTab, setEngineeringTab] = useState<EngineeringTab>("script");
  const [scriptLogs, setScriptLogs] = useState<string[]>([]);
  const [visionIssues, setVisionIssues] = useState<VisionIssue[] | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; x: number; y: number } | null>(null);
  const [live, setLive] = useState<Record<string, number>>({
    Tank_Level: 48,
    Fill_Valve: 0,
    Drain_Pump: 0,
    Conveyor_Motor: 1,
    Alarm_Stack: 0,
    Temperature: 68,
    Pressure: 42,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rungly-hmi-screen");
      if (saved) {
        const parsed = JSON.parse(saved) as HmiWidget[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const legacyColors: Record<string, string> = {
            "#2f6f7e": "#6577B3",
            "#8f73c9": "#8A72C0",
            "#c96543": "#8A72C0",
            "#b33838": "#B45F78",
            "#6b5b95": "#7C60B2",
            "#78b7c4": "#8FA7E8",
          };
          setWidgets(
            parsed.map((widget) => ({
              ...widget,
              color: legacyColors[widget.color.toLowerCase()] ?? widget.color,
              ...(widget.kind === "tank" && !widget.script
                ? { event: "OnPress" as const, script: 'SetTag("Fill_Valve", TRUE);\nLog("Fill command sent from tank faceplate");' }
                : {}),
            })),
          );
        }
      }
    } catch {
      /* ignore malformed local layouts */
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLive((current) => {
        const level = clamp(current.Tank_Level + (current.Fill_Valve ? 0.9 : 0) - (current.Drain_Pump ? 1.2 : 0) - 0.12, 12, 88);
        return {
          ...current,
          Tank_Level: level,
          Fill_Valve: level < 35 ? 1 : level > 70 ? 0 : current.Fill_Valve,
          Drain_Pump: level > 82 ? 1 : level < 74 ? 0 : current.Drain_Pump,
          Temperature: clamp(68 + Math.sin(Date.now() / 4200) * 4, 40, 90),
          Pressure: clamp(42 + Math.sin(Date.now() / 2900) * 7, 20, 70),
          Alarm_Stack: level > 84 || current.Temperature > 78 ? 1 : 0,
        };
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, []);

  const selected = widgets.find((widget) => widget.id === selectedId);

  const update = (id: string, patch: Partial<HmiWidget>) => {
    setWidgets((current) => current.map((widget) => (widget.id === id ? { ...widget, ...patch } : widget)));
  };

  const add = (kind: WidgetKind) => {
    const id = `w${Date.now()}`;
    const label = PALETTE.find((item) => item.kind === kind)?.label ?? "Widget";
    const next: HmiWidget = {
      id,
      kind,
      label,
      tag: kind === "alarm" ? "Alarm_Stack" : kind === "gauge" ? "Pressure" : "Tank_Level",
      x: 60 + (widgets.length % 4) * 26,
      y: 80 + (widgets.length % 3) * 28,
      w: kind === "alarm" ? 420 : kind === "trend" ? 300 : 160,
      h: kind === "alarm" ? 64 : kind === "trend" ? 100 : 120,
      color: kind === "alarm" ? "#B45F78" : kind === "gauge" ? "#8A72C0" : "#6577B3",
      event: kind === "button" ? "OnPress" : kind === "alarm" ? "OnAlarm" : undefined,
      script:
        kind === "button"
          ? 'SetTag("Conveyor_Motor", TRUE);\nLog("Start command sent");'
          : kind === "alarm"
            ? 'Log("Alarm condition evaluated");\nShowScreen("Alarm detail");'
            : undefined,
    };
    setWidgets((current) => [...current, next]);
    setSelectedId(id);
  };

  const pointerDown = (event: React.PointerEvent, widget: HmiWidget) => {
    if (preview) return;
    event.stopPropagation();
    setSelectedId(widget.id);
    dragRef.current = { id: widget.id, startX: event.clientX, startY: event.clientY, x: widget.x, y: widget.y };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    update(drag.id, {
      x: clamp(drag.x + event.clientX - drag.startX, 0, 780),
      y: clamp(drag.y + event.clientY - drag.startY, 0, 410),
    });
  };

  const pointerUp = () => {
    dragRef.current = null;
  };

  const scriptSource = selected?.script ?? "";

  const updateScript = (source: string) => {
    if (selected) update(selected.id, { script: source });
  };

  const runScript = () => {
    if (!selected) {
      toast({ title: "Select a widget first", description: "Choose a control to run its event script.", tone: "error" });
      return;
    }
    const next = { ...live };
    const logs: string[] = [`[${new Date().toLocaleTimeString()}] ${selected.event ?? "OnPress"} · ${selected.label}`];
    const lines = scriptSource.split(/\r?\n/);
    let hasError = false;
    lines.forEach((raw, index) => {
      const line = raw.split("//")[0].trim().replace(/;$/, "");
      if (!line) return;
      const setTag = line.match(/^SetTag\("([^"]+)",\s*(TRUE|FALSE|-?\d+(?:\.\d+)?)\)$/i);
      if (setTag) {
        const tag = setTag[1];
        if (!(tag in next)) {
          logs.push(`line ${index + 1}: unknown tag "${tag}"`);
          hasError = true;
          return;
        }
        const rawValue = setTag[2].toUpperCase();
        next[tag] = rawValue === "TRUE" ? 1 : rawValue === "FALSE" ? 0 : Number(setTag[2]);
        logs.push(`line ${index + 1}: ${tag} := ${rawValue}`);
        return;
      }
      const log = line.match(/^Log\("(.*)"\)$/i);
      if (log) {
        logs.push(`line ${index + 1}: ${log[1]}`);
        return;
      }
      const screen = line.match(/^ShowScreen\("([^"]+)"\)$/i);
      if (screen) {
        logs.push(`line ${index + 1}: navigate → ${screen[1]}`);
        return;
      }
      logs.push(`line ${index + 1}: unsupported statement`);
      hasError = true;
    });
    setLive(next);
    setScriptLogs(logs);
    toast({
      title: hasError ? "Script ran with errors" : "Script executed",
      description: hasError ? "See the script console for line details." : "Tags and navigation actions were applied to the preview.",
      tone: hasError ? "error" : "success",
    });
  };

  const runVision = () => {
    const issues: VisionIssue[] = [];
    if (widgets.length === 0) {
      issues.push({ severity: "fail", message: "No widgets on the screen." });
    }
    if (!widgets.some((widget) => widget.kind === "alarm")) {
      issues.push({ severity: "fail", message: "No alarm banner. Operators need a visible abnormal-condition cue." });
    }
    if (!widgets.some((widget) => widget.kind === "button")) {
      issues.push({ severity: "warn", message: "No operator action control. Add a button for a deliberate command." });
    }
    if (!widgets.some((widget) => ["tank", "gauge", "numeric", "trend"].includes(widget.kind))) {
      issues.push({ severity: "warn", message: "No process value or trend. Add at least one signal readout." });
    }
    for (const widget of widgets) {
      if (!widget.tag) issues.push({ severity: "fail", message: `${widget.label} has no tag binding.` });
      if (widget.x < 0 || widget.y < 0 || widget.x + widget.w > 900 || widget.y + widget.h > 540) {
        issues.push({ severity: "fail", message: `${widget.label} is outside the 900 × 540 screen.` });
      }
      if (widget.w < 60 || widget.h < 40) {
        issues.push({ severity: "warn", message: `${widget.label} may be too small to read at a distance.` });
      }
    }
    for (let i = 0; i < widgets.length; i += 1) {
      for (let j = i + 1; j < widgets.length; j += 1) {
        const a = widgets[i];
        const b = widgets[j];
        if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) {
          issues.push({ severity: "warn", message: `${a.label} overlaps ${b.label}.` });
        }
      }
    }
    if (new Set(widgets.map((widget) => widget.label)).size !== widgets.length) {
      issues.push({ severity: "warn", message: "Duplicate widget labels make the screen harder to scan." });
    }
    if (issues.length === 0) {
      issues.push({ severity: "pass", message: "All screen checks passed. Bindings, hierarchy, and operator actions are present." });
    }
    setVisionIssues(issues);
    setEngineeringTab("vision");
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Automation studio</p>
          <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">HMI designer</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
            Build an operator screen from live tags. Drag widgets, bind them to PLC tags, and preview
            the screen exactly as it will run on the panel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPreview((value) => !value)}>
            <Monitor className="h-3.5 w-3.5" /> {preview ? "Exit preview" : "Preview"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setWidgets(DEFAULT_WIDGETS);
              setSelectedId("w1");
              toast({ title: "Example screen restored", tone: "info" });
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button variant="outline" size="sm" onClick={runVision}>
            <Eye className="h-3.5 w-3.5" /> Vision test
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              try {
                localStorage.setItem("rungly-hmi-screen", JSON.stringify(widgets));
              } catch {
                /* storage can be unavailable */
              }
              toast({ title: "HMI screen saved", description: "Layout saved in this browser.", tone: "success" });
            }}
          >
            <Save className="h-3.5 w-3.5" /> Save screen
          </Button>
        </div>
      </div>

      <div className="mt-5 grid min-w-0 gap-3 lg:grid-cols-[168px_minmax(0,1fr)_230px]">
        <div className="rounded-xl border border-line bg-panel p-2">
          <p className="px-2 pb-2 pt-1 font-mono text-[9px] uppercase tracking-wider text-faint">Widgets</p>
          <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
            {PALETTE.map((item) => (
              <button
                key={item.kind}
                onClick={() => add(item.kind)}
                className="flex items-center gap-2 rounded-lg border border-line px-2 py-2 text-left text-[10px] text-muted transition hover:border-lineStrong hover:bg-surface hover:text-ink"
              >
                <item.icon className="h-3.5 w-3.5 text-accent" />
                {item.label}
                <Plus className="ml-auto h-3 w-3 text-faint" />
              </button>
            ))}
          </div>
          {!preview && selected ? (
            <div className="mt-3 border-t border-line pt-3">
              <p className="px-2 font-mono text-[9px] uppercase tracking-wider text-faint">Layout</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[
                  { key: "x", label: "X" },
                  { key: "y", label: "Y" },
                  { key: "w", label: "W" },
                  { key: "h", label: "H" },
                ].map((field) => (
                  <label key={field.key} className="block">
                    <span className="text-[8px] text-faint">{field.label}</span>
                    <input
                      type="number"
                      value={selected[field.key as "x" | "y" | "w" | "h"]}
                      onChange={(event) => update(selected.id, { [field.key]: Number(event.target.value) })}
                      className="mt-0.5 h-7 w-full rounded border border-line bg-surface px-1.5 font-mono text-[9px] text-ink outline-none focus:border-accent/60"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="min-w-0 overflow-x-auto rounded-xl border border-line bg-surface p-3 scrollbar-thin">
          <div
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerLeave={pointerUp}
            className={cn(
              "relative mx-auto h-[540px] w-[900px] overflow-hidden rounded-lg border border-line bg-[#fbfaf7] grid-paper hmi-canvas",
              !preview && "cursor-crosshair",
            )}
            onClick={() => !preview && setSelectedId("")}
          >
            <div className="absolute inset-x-0 top-0 flex h-9 items-center justify-between border-b border-line bg-panel px-3">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink">Rungly packaging line · HMI-01</span>
              <span className={live.Alarm_Stack ? "font-mono text-[9px] text-rose" : "font-mono text-[9px] text-accent-bright"}>
                {live.Alarm_Stack ? "ALARM" : "NORMAL"}
              </span>
            </div>
            {widgets.map((widget) => (
              <div
                key={widget.id}
                onPointerDown={(event) => pointerDown(event, widget)}
                onClick={(event) => event.stopPropagation()}
                className={cn(
                  "absolute select-none rounded-lg border bg-white p-2 shadow-sm",
                  selectedId === widget.id && !preview ? "border-accent ring-2 ring-accent/20" : "border-line",
                  !preview && "cursor-grab active:cursor-grabbing",
                )}
                style={{ left: widget.x, top: widget.y, width: widget.w, height: widget.h }}
              >
                <HmiWidgetView widget={widget} live={live} />
              </div>
            ))}
            {widgets.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <SlidersHorizontal className="h-7 w-7 text-faint" />
                <p className="mt-2 text-xs font-medium text-ink">Start with a widget</p>
                <p className="mt-1 text-[10px] text-faint">Choose a control from the palette.</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-panel p-3">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[9px] uppercase tracking-wider text-faint">Properties</p>
            {selected ? (
              <button
                onClick={() => {
                  setWidgets((current) => current.filter((widget) => widget.id !== selected.id));
                  setSelectedId("");
                }}
                className="rounded p-1 text-faint hover:bg-rose/10 hover:text-rose"
                aria-label="Delete widget"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          {selected ? (
            <div className="mt-3 space-y-2.5">
              <label className="block">
                <span className="text-[9px] text-faint">Label</span>
                <input
                  value={selected.label}
                  onChange={(event) => update(selected.id, { label: event.target.value })}
                  className="mt-1 h-8 w-full rounded border border-line bg-surface px-2 text-[10px] text-ink outline-none focus:border-accent/60"
                />
              </label>
              <label className="block">
                <span className="text-[9px] text-faint">Tag binding</span>
                <select
                  value={selected.tag}
                  onChange={(event) => update(selected.id, { tag: event.target.value })}
                  className="mt-1 h-8 w-full rounded border border-line bg-surface px-2 text-[10px] text-ink outline-none focus:border-accent/60"
                >
                  {TAG_OPTIONS.map((tag) => (
                    <option key={tag.name} value={tag.name}>{tag.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[9px] text-faint">Accent</span>
                <input
                  type="color"
                  value={selected.color}
                  onChange={(event) => update(selected.id, { color: event.target.value })}
                  className="mt-1 h-8 w-full cursor-pointer rounded border border-line bg-surface p-1"
                />
              </label>
              <div className="rounded-lg border border-line bg-surface p-2 font-mono text-[8px] text-faint">
                <p>live value</p>
                <p className="mt-1 text-[12px] text-ink">{live[selected.tag]?.toFixed(1)}</p>
                <p className="mt-1">bound to {selected.tag}</p>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center text-center">
              <MousePointer2 className="h-6 w-6 text-faint" />
              <p className="mt-2 text-[10px] text-muted">Select a widget to edit</p>
              <p className="mt-1 text-[9px] leading-relaxed text-faint">Drag widgets directly on the canvas.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-line bg-panel">
        <div className="flex flex-wrap items-center gap-1 border-b border-line px-2 py-1.5">
          <button
            onClick={() => setEngineeringTab("script")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[10px] font-medium",
              engineeringTab === "script" ? "bg-surface text-ink" : "text-faint hover:text-ink",
            )}
          >
            <Code2 className="h-3.5 w-3.5" /> HMI scripting
          </button>
          <button
            onClick={() => setEngineeringTab("vision")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[10px] font-medium",
              engineeringTab === "vision" ? "bg-surface text-ink" : "text-faint hover:text-ink",
            )}
          >
            <Eye className="h-3.5 w-3.5" /> Vision QA
          </button>
          <span className="ml-auto hidden font-mono text-[8px] text-faint sm:block">
            operator-screen engineering
          </span>
        </div>

        {engineeringTab === "script" ? (
          <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              {selected ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-muted">Event on {selected.label}</span>
                    <select
                      value={selected.event ?? "OnPress"}
                      onChange={(event) => update(selected.id, { event: event.target.value as ScriptEvent })}
                      className="h-7 rounded border border-line bg-surface px-2 font-mono text-[9px] text-ink outline-none focus:border-accent/60"
                    >
                      <option value="OnPress">OnPress</option>
                      <option value="OnOpen">OnOpen</option>
                      <option value="OnAlarm">OnAlarm</option>
                    </select>
                    <Button size="sm" variant="outline" onClick={runScript}>
                      <Play className="h-3 w-3" /> Run script
                    </Button>
                  </div>
                  <textarea
                    value={scriptSource}
                    onChange={(event) => updateScript(event.target.value)}
                    rows={7}
                    spellCheck={false}
                    placeholder={'SetTag("Fill_Valve", TRUE);\nLog("Fill command sent");'}
                    className="mt-2 w-full resize-y rounded-lg border border-line bg-surface p-3 font-mono text-[10px] leading-relaxed text-ink outline-none focus:border-accent/60"
                  />
                  <p className="mt-1 font-mono text-[8px] text-faint">
                    supported · SetTag("Tag", TRUE) · Log("message") · ShowScreen("Screen")
                  </p>
                </>
              ) : (
                <p className="py-8 text-center text-[11px] text-faint">Select a widget to attach an event script.</p>
              )}
            </div>
            <div className="rounded-lg border border-line bg-surface p-2">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Script console</p>
              <div className="mt-1.5 max-h-36 overflow-y-auto font-mono text-[8.5px] leading-relaxed text-muted scrollbar-thin">
                {scriptLogs.length ? scriptLogs.map((line, index) => <p key={index}>{line}</p>) : <p className="text-faint">Run a script to see tag writes and navigation actions.</p>}
              </div>
            </div>
          </div>
        ) : null}

        {engineeringTab === "vision" ? (
          <div className="p-3">
            {visionIssues ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-ink">Vision QA</p>
                    <p className="mt-0.5 text-[10px] text-faint">Layout, bindings, hierarchy, and operator-action checks.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-semibold text-ink">{Math.max(0, 100 - visionIssues.filter((issue) => issue.severity === "fail").length * 20 - visionIssues.filter((issue) => issue.severity === "warn").length * 6)}</p>
                    <p className="font-mono text-[8px] text-faint">screen score</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  {visionIssues.map((issue, index) => (
                    <div key={index} className="flex items-start gap-2 rounded-lg border border-line bg-surface px-2.5 py-2">
                      {issue.severity === "pass" ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> : issue.severity === "warn" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose" />}
                      <span className="text-[10px] text-muted">{issue.message}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center py-6 text-center">
                <Eye className="h-6 w-6 text-faint" />
                <p className="mt-2 text-[11px] font-medium text-ink">Run a screen vision test</p>
                <p className="mt-1 max-w-md text-[10px] leading-relaxed text-faint">
                  The QA pass checks off-screen widgets, overlaps, unbound tags, alarm visibility, process values, and operator actions.
                </p>
                <Button variant="primary" size="sm" className="mt-3" onClick={runVision}>
                  <Eye className="h-3.5 w-3.5" /> Run vision test
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-[10px] text-muted">
        <span className="inline-flex items-center gap-2">
          <BarChart3 className="h-3.5 w-3.5 text-accent" />
          Tag bindings: {TAG_OPTIONS.length} · preview refresh 450 ms · screen 900 × 540
        </span>
        <span className="font-mono text-[9px] text-faint">HMI preview · values simulated from plant tags</span>
      </div>
    </div>
  );
}

function HmiWidgetView({ widget, live }: { widget: HmiWidget; live: Record<string, number> }) {
  const value = live[widget.tag] ?? 0;
  const option = TAG_OPTIONS.find((tag) => tag.name === widget.tag);
  const percent = option ? clamp(((value - option.min) / Math.max(1, option.max - option.min)) * 100, 0, 100) : 0;

  if (widget.kind === "tank") {
    return (
      <div className="flex h-full flex-col">
        <p className="text-[9px] font-medium text-ink">{widget.label}</p>
        <div className="relative mt-1 flex-1 overflow-hidden rounded border border-line bg-surface">
          <div className="absolute inset-x-0 bottom-0 bg-[#8FA7E8]" style={{ height: `${percent}%` }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] text-ink">{value.toFixed(0)}%</span>
          </div>
        </div>
      </div>
    );
  }
  if (widget.kind === "gauge") {
    const dash = 132 * (percent / 100);
    return (
      <div className="flex h-full flex-col items-center">
        <p className="self-start text-[9px] font-medium text-ink">{widget.label}</p>
        <svg viewBox="0 0 100 54" className="mt-1 w-full">
          <path d="M10 48 A40 40 0 0 1 90 48" fill="none" stroke="rgb(var(--line))" strokeWidth="8" strokeLinecap="round" />
          <path d="M10 48 A40 40 0 0 1 90 48" fill="none" stroke={widget.color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${dash} 132`} />
          <text x="50" y="43" textAnchor="middle" fontSize="14" fill="rgb(var(--ink))" fontFamily="monospace">{value.toFixed(0)}</text>
        </svg>
        <p className="mt-auto font-mono text-[8px] text-faint">{option?.unit}</p>
      </div>
    );
  }
  if (widget.kind === "numeric") {
    return (
      <div className="flex h-full flex-col justify-between">
        <p className="text-[9px] font-medium text-ink">{widget.label}</p>
        <p className="font-mono text-2xl text-ink">{value.toFixed(1)}<span className="ml-1 text-[10px] text-faint">{option?.unit}</span></p>
        <p className="truncate font-mono text-[8px] text-faint">{widget.tag}</p>
      </div>
    );
  }
  if (widget.kind === "button") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-full border-2", value ? "border-accent bg-accent/10 text-accent" : "border-line text-faint")}>
          <MousePointer2 className="h-4 w-4" />
        </span>
        <p className="text-[9px] font-medium text-ink">{widget.label}</p>
        <p className="font-mono text-[8px] text-faint">{value ? "ON" : "OFF"}</p>
      </div>
    );
  }
  if (widget.kind === "alarm") {
    const alarm = value > 0;
    return (
      <div className={cn("flex h-full items-center gap-3 rounded-md border px-3", alarm ? "border-rose bg-rose/10" : "border-line bg-surface")}>
        <AlertTriangle className={cn("h-4 w-4", alarm ? "text-rose" : "text-faint")} />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-ink">{widget.label}</p>
          <p className="truncate font-mono text-[8px] text-faint">{alarm ? `${widget.tag} is active` : "No active alarms"}</p>
        </div>
        <span className={cn("ml-auto rounded px-2 py-0.5 font-mono text-[8px]", alarm ? "bg-rose text-white" : "bg-surface text-faint")}>
          {alarm ? "ALARM" : "OK"}
        </span>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p className="text-[9px] font-medium text-ink">{widget.label}</p>
        <span className="font-mono text-[8px] text-faint">5m</span>
      </div>
      <svg viewBox="0 0 200 42" preserveAspectRatio="none" className="mt-1 h-full w-full">
        <path d="M0 32 L20 30 L40 34 L60 22 L80 26 L100 18 L120 20 L140 12 L160 16 L180 10 L200 13" fill="none" stroke={widget.color} strokeWidth="1.6" />
      </svg>
    </div>
  );
}
