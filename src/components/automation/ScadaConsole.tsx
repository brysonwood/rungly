"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock3,
  Gauge,
  LineChart,
  Monitor,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Siren,
  TrendingUp,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PlantVisualizer } from "@/components/workspace/PlantVisualizer";

type Tab = "overview" | "alarms" | "trends" | "tags";

interface Alarm {
  id: string;
  time: string;
  tag: string;
  message: string;
  severity: "critical" | "warning" | "info";
  acknowledged: boolean;
}

const INITIAL_ALARMS: Alarm[] = [
  { id: "a1", time: "14:32:08", tag: "Tank_Level", message: "Buffer tank high level", severity: "warning", acknowledged: false },
  { id: "a2", time: "14:18:42", tag: "Drain_Pump", message: "Drain pump feedback mismatch", severity: "critical", acknowledged: false },
  { id: "a3", time: "13:56:11", tag: "Pressure", message: "Discharge pressure above setpoint", severity: "info", acknowledged: true },
  { id: "a4", time: "13:41:03", tag: "Conveyor_Motor", message: "Line 2 awaiting operator", severity: "info", acknowledged: true },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ScadaConsole() {
  const [tab, setTab] = useState<Tab>("overview");
  const [plant, setPlant] = useState<"TANK" | "CONVEYOR">("TANK");
  const [values, setValues] = useState<Record<string, number>>({
    Tank_Level: 54,
    Level_Sensor: 54,
    Fill_Valve: 0,
    Drain_Pump: 0,
    Pressure: 42,
    Temperature: 68,
    Conveyor_Motor: 1,
    Photo_Eye: 0,
    Alarm_Stack: 0,
  });
  const [alarms, setAlarms] = useState<Alarm[]>(INITIAL_ALARMS);
  const [samples, setSamples] = useState<number[]>([48, 50, 49, 53, 55, 54, 52, 51, 52, 54, 55, 54]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setValues((current) => {
        const level = clamp(current.Tank_Level - 0.7 + (current.Fill_Valve ? 1.6 : 0) - (current.Drain_Pump ? 1.9 : 0), 18, 82);
        const next = {
          ...current,
          Tank_Level: level,
          Level_Sensor: level,
          Fill_Valve: level < 38 ? 1 : level > 68 ? 0 : current.Fill_Valve,
          Drain_Pump: level > 78 ? 1 : level < 70 ? 0 : current.Drain_Pump,
          Pressure: clamp(42 + Math.sin(Date.now() / 2600) * 6, 24, 60),
          Temperature: clamp(68 + Math.sin(Date.now() / 5000) * 3, 50, 80),
        };
        setSamples((history) => [...history, Number(level.toFixed(1))].slice(-28));
        return next;
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, []);

  const activeAlarms = alarms.filter((alarm) => !alarm.acknowledged);
  const critical = activeAlarms.filter((alarm) => alarm.severity === "critical").length;
  const uptime = 99.94;
  const oee = 87.4;

  const tagRows = useMemo(
    () => [
      { tag: "Tank_Level", source: "Plant/Tank/Level", value: `${values.Tank_Level.toFixed(1)} %`, kind: "REAL", state: values.Tank_Level > 75 ? "HIGH" : "NORMAL" },
      { tag: "Pressure", source: "Plant/Header/Pressure", value: `${values.Pressure.toFixed(1)} psi`, kind: "REAL", state: values.Pressure > 55 ? "HIGH" : "NORMAL" },
      { tag: "Temperature", source: "Plant/Header/Temperature", value: `${values.Temperature.toFixed(1)} °C`, kind: "REAL", state: values.Temperature > 75 ? "HIGH" : "NORMAL" },
      { tag: "Fill_Valve", source: "Plant/Tank/FillValve", value: values.Fill_Valve ? "TRUE" : "FALSE", kind: "BOOL", state: values.Fill_Valve ? "OPEN" : "CLOSED" },
      { tag: "Drain_Pump", source: "Plant/Drain/Pump", value: values.Drain_Pump ? "TRUE" : "FALSE", kind: "BOOL", state: values.Drain_Pump ? "RUN" : "STOP" },
      { tag: "Conveyor_Motor", source: "Line/Main/Motor", value: values.Conveyor_Motor ? "TRUE" : "FALSE", kind: "BOOL", state: values.Conveyor_Motor ? "RUN" : "STOP" },
      { tag: "Photo_Eye", source: "Line/Infeed/Eye", value: values.Photo_Eye ? "TRUE" : "FALSE", kind: "BOOL", state: values.Photo_Eye ? "BLOCKED" : "CLEAR" },
    ],
    [values],
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Operations</p>
          <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">SCADA console</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
            A live operations view for the same plant model: process mimic, alarms, trends, and tag
            diagnostics. Switch between the tank and packaging line.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-line bg-panel p-0.5">
            {(["TANK", "CONVEYOR"] as const).map((item) => (
              <button
                key={item}
                onClick={() => setPlant(item)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[10px] font-medium transition",
                  plant === item ? "bg-surface text-ink shadow-sm" : "text-faint hover:text-ink",
                )}
              >
                {item === "TANK" ? "Buffer tank" : "Packaging line"}
              </button>
            ))}
          </div>
          <Link href="/hmi" className={buttonStyles("outline", "sm")}>
            <Monitor className="h-3.5 w-3.5" /> Open HMI designer
          </Link>
          <Button variant="primary" size="sm" onClick={() => setAlarms((current) => current.map((alarm) => ({ ...alarm, acknowledged: true })))}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledge all
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "OEE", value: `${oee}%`, hint: "target 85%", icon: Gauge, good: oee > 85 },
          { label: "Throughput", value: plant === "TANK" ? "18.4 kL/h" : "142 cpm", hint: "last 15 min", icon: TrendingUp, good: true },
          { label: "Active alarms", value: activeAlarms.length, hint: `${critical} critical`, icon: Bell, good: activeAlarms.length === 0 },
          { label: "Site uptime", value: `${uptime}%`, hint: "rolling 30 days", icon: ShieldCheck, good: true },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">{stat.label}</p>
              <stat.icon className={cn("h-3.5 w-3.5", stat.good ? "text-accent" : "text-rose")} />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{stat.value}</p>
            <p className="mt-0.5 text-[10px] text-faint">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-panel px-2 py-1.5 no-scrollbar">
        {([
          ["overview", "Overview", Activity],
          ["alarms", `Alarms (${activeAlarms.length})`, Siren],
          ["trends", "Trends", LineChart],
          ["tags", "Tag browser", Radio],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[11px] font-medium transition",
              tab === id ? "bg-surface text-ink" : "text-faint hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 pr-2 font-mono text-[8px] text-faint sm:flex">
          <Wifi className="h-3 w-3 text-accent" /> live · 600 ms refresh
        </span>
      </div>

      {tab === "overview" ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
          <div className="rounded-xl border border-line bg-panel p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-3.5 w-3.5 text-accent" />
                <p className="text-[11px] font-semibold text-ink">{plant === "TANK" ? "Buffer tank · area 20" : "Packaging line · area 10"}</p>
              </div>
              <Badge tone="emerald" dot>RUNNING</Badge>
            </div>
            <div className="mt-3 h-[280px] overflow-hidden rounded-lg border border-line bg-surface">
              <PlantVisualizer
                kind={plant}
                values={{ ...values, Conveyor_Motor: values.Conveyor_Motor, Photo_Eye: values.Photo_Eye }}
                className="h-full"
              />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[
                { label: "Level", value: `${values.Tank_Level.toFixed(1)}%` },
                { label: "Pressure", value: `${values.Pressure.toFixed(1)} psi` },
                { label: "Temperature", value: `${values.Temperature.toFixed(1)} °C` },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-surface px-2 py-1.5">
                  <p className="font-mono text-[8px] text-faint">{item.label}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-ink">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-line bg-panel p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-ink">Alarm summary</p>
                <Link href="#" className="text-[9px] text-accent-bright hover:underline" onClick={() => setTab("alarms")}>
                  view all
                </Link>
              </div>
              <div className="mt-2 space-y-1.5">
                {alarms.slice(0, 4).map((alarm) => (
                  <div key={alarm.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface/60 px-2.5 py-2">
                    <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", alarm.acknowledged ? "bg-faint/40" : alarm.severity === "critical" ? "bg-rose" : alarm.severity === "warning" ? "bg-amber" : "bg-cyan")} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] text-ink">{alarm.message}</p>
                      <p className="font-mono text-[8px] text-faint">{alarm.time} · {alarm.tag}</p>
                    </div>
                    <span className="font-mono text-[8px] text-faint">{alarm.acknowledged ? "ACK" : alarm.severity.toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-panel p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-ink">Level trend</p>
                <span className="font-mono text-[8px] text-faint">last 17 min</span>
              </div>
              <MiniTrend samples={samples} />
              <div className="mt-2 flex items-center justify-between font-mono text-[8px] text-faint">
                <span>min 38.2%</span>
                <span className="text-accent-bright">now {values.Tank_Level.toFixed(1)}%</span>
                <span>max 72.4%</span>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-panel p-3">
              <p className="text-[11px] font-semibold text-ink">Controller health</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[
                  { label: "CPU", value: "22%", icon: Server },
                  { label: "Scan time", value: "8.4 ms", icon: Clock3 },
                  { label: "Network", value: "OK", icon: Wifi },
                  { label: "Backup", value: "2h ago", icon: RefreshCw },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5">
                    <item.icon className="h-3 w-3 text-faint" />
                    <span className="text-[9px] text-muted">{item.label}</span>
                    <span className="ml-auto font-mono text-[9px] text-ink">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "alarms" ? (
        <div className="mt-3 rounded-xl border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Alarm & event log</p>
              <p className="mt-0.5 text-[10px] text-faint">Acknowledge active conditions and inspect the sequence of events.</p>
            </div>
            <Badge tone={activeAlarms.length ? "rose" : "emerald"}>{activeAlarms.length ? `${activeAlarms.length} active` : "all clear"}</Badge>
          </div>
          <div className="divide-y divide-line">
            {alarms.map((alarm) => (
              <div key={alarm.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <AlertTriangle className={cn("h-4 w-4", alarm.severity === "critical" ? "text-rose" : alarm.severity === "warning" ? "text-amber" : "text-cyan")} />
                <span className="w-16 font-mono text-[9px] text-faint">{alarm.time}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-ink">{alarm.message}</p>
                  <p className="mt-0.5 font-mono text-[8px] text-faint">{alarm.tag} · {alarm.severity}</p>
                </div>
                {alarm.acknowledged ? (
                  <Badge tone="neutral">acknowledged</Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAlarms((current) => current.map((item) => (item.id === alarm.id ? { ...item, acknowledged: true } : item)))}
                  >
                    Acknowledge
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "trends" ? (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-panel p-4">
            <p className="text-sm font-semibold text-ink">Tank level</p>
            <p className="mt-0.5 text-[10px] text-faint">Live process value · 0–100%</p>
            <MiniTrend samples={samples} height={180} />
          </div>
          <div className="rounded-xl border border-line bg-panel p-4">
            <p className="text-sm font-semibold text-ink">Discharge pressure</p>
            <p className="mt-0.5 text-[10px] text-faint">Live process value · psi</p>
            <MiniTrend samples={samples.map((value) => 42 + (value - 54) * 0.7)} height={180} color="rgb(var(--violet))" />
          </div>
          <div className="rounded-xl border border-line bg-panel p-4 lg:col-span-2">
            <p className="text-sm font-semibold text-ink">Performance</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Availability", value: 98.2 },
                { label: "Performance", value: 91.4 },
                { label: "Quality", value: 97.6 },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted">{item.label}</span>
                    <span className="font-mono text-[9px] text-ink">{item.value}%</span>
                  </div>
                  <Progress value={item.value} className="mt-1.5" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "tags" ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Tag browser</p>
              <p className="mt-0.5 text-[10px] text-faint">Live values from the plant tag provider.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[8px] text-accent-bright">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-bright" /> ONLINE
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-line bg-surface/60 font-mono text-[8px] uppercase tracking-wider text-faint">
                  <th className="px-4 py-2 font-normal">Tag</th>
                  <th className="px-4 py-2 font-normal">Tag path</th>
                  <th className="px-4 py-2 font-normal">Type</th>
                  <th className="px-4 py-2 font-normal">Value</th>
                  <th className="px-4 py-2 font-normal">State</th>
                </tr>
              </thead>
              <tbody>
                {tagRows.map((row) => (
                  <tr key={row.tag} className="border-b border-line/60 last:border-0">
                    <td className="px-4 py-2 font-mono text-[10px] text-ink">{row.tag}</td>
                    <td className="px-4 py-2 font-mono text-[9px] text-faint">{row.source}</td>
                    <td className="px-4 py-2 font-mono text-[9px] text-faint">{row.kind}</td>
                    <td className="px-4 py-2 font-mono text-[10px] text-ink">{row.value}</td>
                    <td className={cn("px-4 py-2 font-mono text-[9px]", row.state === "HIGH" || row.state === "BLOCKED" ? "text-amber" : "text-accent-bright")}>{row.state}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-[10px] text-muted">
        <span className="inline-flex items-center gap-2">
          <Server className="h-3.5 w-3.5 text-accent" />
          Site 04 · Line controller ONLINE · tag refresh 600 ms
        </span>
        <span className="inline-flex items-center gap-2 font-mono text-[9px] text-faint">
          <ArrowUpRight className="h-3 w-3" /> values are simulated for the demo
        </span>
      </div>
    </div>
  );
}

function MiniTrend({
  samples,
  height = 96,
  color = "rgb(var(--accent))",
}: {
  samples: number[];
  height?: number;
  color?: string;
}) {
  const min = Math.min(...samples) - 2;
  const max = Math.max(...samples) + 2;
  const points = samples
    .map((value, index) => {
      const x = (index / Math.max(1, samples.length - 1)) * 100;
      const y = 100 - ((value - min) / Math.max(1, max - min)) * 100;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <div className="mt-2 rounded-lg border border-line bg-surface p-2" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        {[20, 40, 60, 80].map((y) => (
          <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgb(var(--line))" strokeWidth="0.35" strokeDasharray="1 2" />
        ))}
        <polyline points={points} fill="none" stroke={color} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
