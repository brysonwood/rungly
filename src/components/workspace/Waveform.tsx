"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { Activity, Waves } from "lucide-react";
import type { WaveSample } from "@/lib/plc/types";
import { cn } from "@/lib/utils";

export interface WaveSignal {
  name: string;
  label?: string;
  kind: "digital" | "analog";
  color?: string;
  unit?: string;
}

export interface WaveMarker {
  timeMs: number;
  ok: boolean;
  label?: string;
}

const WIDTH = 1000;
const LABEL_WIDTH = 158;
const PLOT_LEFT = 172;
const PLOT_RIGHT = 982;
const HEADER = 26;
const AXIS = 24;
const DIGITAL_ROW = 34;
const ANALOG_ROW = 50;

function timeLabel(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1)}s`;
}

function valueLabel(value: boolean | number | undefined, unit?: string): string {
  if (value === undefined) return "—";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return unit ? `${text} ${unit}` : text;
}

export function Waveform({
  samples,
  signals,
  durationMs,
  currentTimeMs,
  markers = [],
  className,
  height,
}: {
  samples: WaveSample[];
  signals: WaveSignal[];
  durationMs?: number;
  currentTimeMs?: number;
  markers?: WaveMarker[];
  className?: string;
  height?: number;
}) {
  const [hover, setHover] = useState<{ x: number; timeMs: number; index: number } | null>(null);

  const duration = Math.max(
    10,
    durationMs ?? 0,
    samples.length > 0 ? samples[samples.length - 1].timeMs : 0,
  );

  const rows = useMemo(() => {
    let y = HEADER;
    return signals.map((signal) => {
      const rowHeight = signal.kind === "digital" ? DIGITAL_ROW : ANALOG_ROW;
      const row = { signal, top: y, height: rowHeight };
      y += rowHeight;
      return row;
    });
  }, [signals]);

  const chartHeight = HEADER + rows.reduce((sum, row) => sum + row.height, 0) + AXIS;

  const analogRanges = useMemo(() => {
    const ranges: Record<string, { min: number; max: number }> = {};
    for (const signal of signals) {
      if (signal.kind !== "analog") continue;
      let min = Infinity;
      let max = -Infinity;
      for (const sample of samples) {
        const value = sample.values[signal.name];
        if (typeof value === "number") {
          min = Math.min(min, value);
          max = Math.max(max, value);
        }
      }
      if (!Number.isFinite(min) || !Number.isFinite(max)) {
        min = 0;
        max = 100;
      }
      if (min === max) {
        min -= 1;
        max += 1;
      }
      ranges[signal.name] = { min, max };
    }
    return ranges;
  }, [samples, signals]);

  if (samples.length === 0) {
    return (
      <div
        className={cn(
          "flex h-full min-h-[220px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-lineStrong/60 bg-surface/30 text-faint",
          className,
        )}
      >
        <Waves className="h-6 w-6 text-faint/60" />
        <p className="text-xs">Run the sandbox or a test case to record a waveform.</p>
        <p className="font-mono text-[9px] text-faint/60">10 ms sample rate · digital + analog</p>
      </div>
    );
  }

  const xFor = (timeMs: number) =>
    PLOT_LEFT + (Math.min(duration, Math.max(0, timeMs)) / duration) * (PLOT_RIGHT - PLOT_LEFT);

  const pathForDigital = (signal: WaveSignal, top: number, rowHeight: number) => {
    const high = top + 7;
    const low = top + rowHeight - 7;
    if (samples.length === 0) return "";
    let lastValue = Boolean(samples[0].values[signal.name]);
    let path = `M ${PLOT_LEFT} ${lastValue ? high : low}`;
    let lastX = PLOT_LEFT;
    for (let i = 1; i < samples.length; i += 1) {
      const value = Boolean(samples[i].values[signal.name]);
      const x = xFor(samples[i].timeMs);
      if (value !== lastValue) {
        path += ` H ${x.toFixed(2)} V ${value ? high : low}`;
        lastValue = value;
        lastX = x;
      }
    }
    path += ` H ${PLOT_RIGHT}`;
    return path;
  };

  const pathForAnalog = (signal: WaveSignal, top: number, rowHeight: number) => {
    const range = analogRanges[signal.name] ?? { min: 0, max: 100 };
    const padding = 8;
    const usable = rowHeight - padding * 2;
    const stride = Math.max(1, Math.ceil(samples.length / 900));
    const points: string[] = [];
    for (let i = 0; i < samples.length; i += stride) {
      const sample = samples[i];
      const value = Number(sample.values[signal.name] ?? 0);
      const ratio = (value - range.min) / (range.max - range.min);
      const y = top + rowHeight - padding - ratio * usable;
      points.push(`${xFor(sample.timeMs).toFixed(2)},${y.toFixed(2)}`);
    }
    if ((samples.length - 1) % stride !== 0) {
      const sample = samples[samples.length - 1];
      const value = Number(sample.values[signal.name] ?? 0);
      const ratio = (value - range.min) / (range.max - range.min);
      const y = top + rowHeight - padding - ratio * usable;
      points.push(`${xFor(sample.timeMs).toFixed(2)},${y.toFixed(2)}`);
    }
    return points.join(" ");
  };

  const hoverSample = hover ? samples[hover.index] : undefined;

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const clamped = Math.min(PLOT_RIGHT, Math.max(PLOT_LEFT, x));
    const timeMs = ((clamped - PLOT_LEFT) / (PLOT_RIGHT - PLOT_LEFT)) * duration;
    let best = 0;
    let distance = Infinity;
    for (let i = 0; i < samples.length; i += 1) {
      const diff = Math.abs(samples[i].timeMs - timeMs);
      if (diff < distance) {
        distance = diff;
        best = i;
      }
    }
    setHover({ x: clamped, timeMs: samples[best]?.timeMs ?? timeMs, index: best });
  };

  const tickCount = 6;
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) => {
    const ratio = index / tickCount;
    return {
      x: PLOT_LEFT + ratio * (PLOT_RIGHT - PLOT_LEFT),
      label: timeLabel(ratio * duration),
    };
  });

  return (
    <div className={cn("relative overflow-hidden rounded-lg border border-line bg-panel", className)}>
      <div className="flex items-center justify-between border-b border-line/70 px-3 py-1.5">
        <div className="flex items-center gap-2 font-mono text-[9px] text-faint">
          <Activity className="h-3 w-3 text-accent-bright/70" />
          <span>logic analyzer</span>
          <span className="text-faint/50">·</span>
          <span>{samples.length} samples</span>
          <span className="text-faint/50">·</span>
          <span>{timeLabel(duration)}</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[8px] text-faint">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-3 rounded-full bg-accent" /> digital
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-3 rounded-full bg-cyan" /> analog
          </span>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${chartHeight}`}
        width="100%"
        height={height ?? chartHeight}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        className="block"
        role="img"
        aria-label="PLC signal waveform"
      >
        <rect
          x={PLOT_LEFT}
          y={HEADER}
          width={PLOT_RIGHT - PLOT_LEFT}
          height={chartHeight - HEADER - AXIS}
          fill="rgb(var(--surface))"
        />
        {rows.map((row, index) => (
          <g key={row.signal.name}>
            <rect
              x={PLOT_LEFT}
              y={row.top}
              width={PLOT_RIGHT - PLOT_LEFT}
              height={row.height}
              fill={index % 2 === 0 ? "rgb(var(--surface))" : "transparent"}
            />
            <line
              x1={PLOT_LEFT}
              x2={PLOT_RIGHT}
              y1={row.top + row.height}
              y2={row.top + row.height}
              stroke="rgb(var(--line))"
              strokeWidth="1"
            />
            <circle
              cx={10}
              cy={row.top + row.height / 2}
              r={2.5}
              fill={row.signal.color ?? (row.signal.kind === "digital" ? "rgb(var(--accent))" : "rgb(var(--cyan))")}
            />
            <text
              x={19}
              y={row.top + row.height / 2 + 3}
              fontSize="9.5"
              fontFamily="var(--font-mono)"
              fill="rgb(var(--muted))"
            >
              {row.signal.label ?? row.signal.name}
            </text>
            <text
              x={LABEL_WIDTH - 6}
              y={row.top + row.height / 2 + 3}
              fontSize="7.5"
              textAnchor="end"
              fontFamily="var(--font-mono)"
              fill="rgb(var(--faint))"
            >
              {row.signal.kind === "analog"
                ? `${analogRanges[row.signal.name]?.min.toFixed(1)}…${analogRanges[row.signal.name]?.max.toFixed(1)}`
                : "BOOL"}
            </text>
            {row.signal.kind === "digital" ? (
              <path
                d={pathForDigital(row.signal, row.top, row.height)}
                fill="none"
                stroke={row.signal.color ?? "rgb(var(--accent))"}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            ) : (
              <polyline
                points={pathForAnalog(row.signal, row.top, row.height)}
                fill="none"
                stroke={row.signal.color ?? "rgb(var(--cyan))"}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            )}
          </g>
        ))}

        {ticks.map((tick) => (
          <g key={tick.x}>
            <line
              x1={tick.x}
              x2={tick.x}
              y1={HEADER}
              y2={chartHeight - AXIS}
              stroke="rgb(var(--line))"
              strokeDasharray="2 4"
            />
            <text
              x={tick.x}
              y={chartHeight - 8}
              textAnchor="middle"
              fontSize="8"
              fontFamily="var(--font-mono)"
              fill="rgb(var(--faint))"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {markers.map((marker, index) => {
          const x = xFor(marker.timeMs);
          return (
            <g key={`${marker.timeMs}-${index}`}>
              <line
                x1={x}
                x2={x}
                y1={HEADER + 2}
                y2={chartHeight - AXIS - 2}
                stroke={marker.ok ? "rgb(var(--accent))" : "rgb(var(--rose))"}
                strokeOpacity="0.3"
                strokeDasharray="2 3"
              />
              <path
                d={`M ${x} ${HEADER + 2} l 3.5 3.5 l -3.5 3.5 l -3.5 -3.5 z`}
                fill={marker.ok ? "rgb(var(--accent))" : "rgb(var(--rose))"}
              />
            </g>
          );
        })}

        {(currentTimeMs ?? hover?.timeMs) !== undefined ? (
          <g>
            <line
              x1={xFor(currentTimeMs ?? hover?.timeMs ?? 0)}
              x2={xFor(currentTimeMs ?? hover?.timeMs ?? 0)}
              y1={HEADER}
              y2={chartHeight - AXIS}
              stroke="rgb(var(--accent))"
              strokeWidth="1"
              strokeOpacity="0.75"
            />
            <circle
              cx={xFor(currentTimeMs ?? hover?.timeMs ?? 0)}
              cy={HEADER}
              r="2.5"
              fill="rgb(var(--accent))"
            />
          </g>
        ) : null}
      </svg>

      {hover && hoverSample ? (
        <div
          className="pointer-events-none absolute top-9 z-10 w-52 -translate-x-1/2 rounded-lg border border-lineStrong bg-panel/95 p-2 shadow-lift backdrop-blur"
          style={{ left: `${(hover.x / WIDTH) * 100}%` }}
        >
          <p className="mb-1 font-mono text-[9px] text-accent-bright">
            t = {timeLabel(hover.timeMs)}
          </p>
          <div className="space-y-0.5">
            {signals.map((signal) => (
              <div key={signal.name} className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[8.5px] text-muted">{signal.name}</span>
                <span
                  className={cn(
                    "font-mono text-[8.5px]",
                    hoverSample.values[signal.name] === true ||
                      (typeof hoverSample.values[signal.name] === "number" &&
                        hoverSample.values[signal.name] !== 0)
                      ? "text-accent-bright"
                      : "text-faint",
                  )}
                >
                  {valueLabel(hoverSample.values[signal.name], signal.unit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
