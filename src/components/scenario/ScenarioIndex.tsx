"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  FlaskConical,
  Play,
  Radar,
  ShieldCheck,
  Target,
  Timer,
  Waves,
} from "lucide-react";
import { scenarios } from "@/lib/data/scenarios";
import { useProgressStore } from "@/lib/store/progress";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function ConveyorArt() {
  return (
    <svg viewBox="0 0 360 140" className="h-full w-full" aria-hidden="true">
      <rect x="24" y="82" width="312" height="8" rx="4" fill="#1B2636" />
      <rect x="32" y="90" width="296" height="14" rx="7" fill="#0F1824" stroke="#26364A" />
      <path d="M44 97h272" stroke="#8A72C0" strokeWidth="2" strokeDasharray="8 6" opacity="0.6" />
      {[60, 110, 160, 210, 260, 310].map((x) => (
        <circle key={x} cx={x} cy="111" r="6" fill="#0B111A" stroke="#29394D" />
      ))}
      {[58, 150, 242].map((x) => (
        <g key={x}>
          <rect x={x} y="59" width="36" height="25" rx="3" fill="#664C98" stroke="#8A72C0" />
          <path d={`M${x} 68h36`} stroke="#B8A1E3" />
        </g>
      ))}
      <line x1="180" y1="22" x2="180" y2="84" stroke="#B45F78" strokeDasharray="3 4" />
      <circle cx="180" cy="22" r="3" fill="#B45F78" />
      <g>
        <rect x="306" y="28" width="7" height="54" fill="#1D2938" />
        <path d="M292 28h35l-6-16h-23z" fill="#B45F78" opacity="0.8" />
        <circle cx="309" cy="16" r="20" fill="#B45F78" opacity="0.08" />
      </g>
      <rect x="42" y="22" width="62" height="20" rx="4" fill="#1B2636" stroke="#8A72C0" />
      <text x="73" y="35" textAnchor="middle" fontSize="8" fill="#B8A1E3" fontFamily="monospace">RUN</text>
    </svg>
  );
}

function TankArt() {
  return (
    <svg viewBox="0 0 360 140" className="h-full w-full" aria-hidden="true">
      <rect x="120" y="18" width="120" height="104" rx="9" fill="#0A1119" stroke="#2C3A4F" strokeWidth="3" />
      <rect x="124" y="52" width="112" height="66" rx="5" fill="#6577B3" opacity="0.45" />
      <path d="M124 52q28-3 56 0t56 0" fill="none" stroke="#B9A4E8" strokeWidth="1.5" opacity="0.7" />
      <path d="M60 30h40v30" stroke="#2C3E54" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="86" y="18" width="28" height="18" rx="3" fill="#1B2636" stroke="#8A72C0" />
      <text x="100" y="30" textAnchor="middle" fontSize="7" fill="#B8A1E3" fontFamily="monospace">FV</text>
      <path d="M240 122v-20" stroke="#2C3E54" strokeWidth="7" />
      <circle cx="240" cy="128" r="8" fill="#1B2636" stroke="#8A72C0" />
      <text x="180" y="92" textAnchor="middle" fontSize="20" fill="#E6F7FF" fontFamily="monospace">50%</text>
      <text x="180" y="108" textAnchor="middle" fontSize="7" fill="#B8A1E3" fontFamily="monospace">LEVEL</text>
      {[0, 30, 70, 100].map((mark) => {
        const y = 122 - (mark / 100) * 104;
        return (
          <g key={mark}>
            <line x1="120" y1={y} x2="240" y2={y} stroke="#B8A1E3" strokeDasharray="3 5" opacity={mark === 30 || mark === 70 ? 0.4 : 0.1} />
            <text x="246" y={y + 3} fontSize="6.5" fill="#48576C" fontFamily="monospace">{mark}%</text>
          </g>
        );
      })}
      <path d="M275 70a20 20 0 0 1 40 0" fill="none" stroke="#9EAEE8" strokeWidth="2" opacity="0.6" />
      <text x="295" y="88" textAnchor="middle" fontSize="7" fill="#4E5E74" fontFamily="monospace">LT-101</text>
    </svg>
  );
}

export function ScenarioIndex() {
  const completed = useProgressStore((state) => state.scenariosCompleted);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Scenario labs
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Break it, then fix it.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Open-ended labs with a live plant. Write the logic, run the guided fault sequence, and
            watch the checklist. This is the closest thing to commissioning without the 3 a.m. call.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-panel/60 px-4 py-3">
          <FlaskConical className="h-5 w-5 text-accent-bright" />
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Labs complete</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              {Object.keys(completed).length}
              <span className="text-faint"> / {scenarios.length}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-7 grid gap-3 lg:grid-cols-2">
        {scenarios.map((scenario) => {
          const isComplete = Boolean(completed[scenario.slug]);
          return (
            <Link
              key={scenario.slug}
              href={`/scenarios/${scenario.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-line bg-panel/60 transition hover:-translate-y-0.5 hover:border-lineStrong hover:shadow-lift"
            >
              <div className="relative h-44 overflow-hidden border-b border-line bg-[#080c14]">
                <div className="absolute inset-0 grid-paper opacity-30" />
                <div className="absolute inset-0 p-4">
                  {scenario.plant === "CONVEYOR" ? <ConveyorArt /> : <TankArt />}
                </div>
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <DifficultyBadge difficulty={scenario.difficulty} />
                  <span className="rounded-full border border-line bg-panel/80 px-2 py-0.5 font-mono text-[8px] text-faint backdrop-blur">
                    {scenario.minutes} min
                  </span>
                  {isComplete ? <Badge tone="emerald" dot>completed</Badge> : null}
                </div>
                <div className="absolute right-4 top-4 rounded-full border border-line bg-panel/80 px-2 py-0.5 font-mono text-[8px] text-accent-bright backdrop-blur">
                  guided plant
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-ink group-hover:text-accent-bright">
                      {scenario.title}
                    </h2>
                    <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-muted">
                      {scenario.subtitle}
                    </p>
                  </div>
                  {scenario.plant === "CONVEYOR" ? (
                    <Radar className="h-5 w-5 shrink-0 text-cyan/70" />
                  ) : (
                    <Waves className="h-5 w-5 shrink-0 text-cyan/70" />
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-1.5">
                  {scenario.objectives.map((objective) => (
                    <div
                      key={objective.id}
                      className="flex items-start gap-1.5 rounded-md border border-line bg-surface/40 px-2 py-1.5"
                    >
                      <Circle className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent/50" />
                      <span className="text-[9px] leading-relaxed text-muted">{objective.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
                  <span className="font-mono text-[8.5px] text-faint">
                    +{scenario.reward} XP · {scenario.objectives.length} objectives
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-accent-bright">
                    {isComplete ? "Replay lab" : "Open lab"} <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {[
          {
            icon: Play,
            title: "Read the brief",
            body: "A real fault scenario with I/O, objectives, and a starter program that is plausible but wrong.",
          },
          {
            icon: Timer,
            title: "Run the sequence",
            body: "The guided test injects jams, draws, reset attempts, and sensor clears on a live plant.",
          },
          {
            icon: ShieldCheck,
            title: "Prove the checklist",
            body: "Objectives only turn green if your logic behaves correctly under the whole sequence.",
          },
        ].map((step, index) => (
          <Card key={step.title} className="relative">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[8px] uppercase tracking-wider text-faint">
                step {String(index + 1).padStart(2, "0")}
              </span>
              <step.icon className="h-4 w-4 text-accent/70" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-ink">{step.title}</h3>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{step.body}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-line bg-panel/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Coming next</p>
            <h2 className="mt-1 text-base font-semibold text-ink">More plants, more failure modes.</h2>
            <p className="mt-1 text-[11px] text-muted">
              Pick-and-place, pump stations, silo level, and a conveyor sorter with a photo-eye array.
            </p>
          </div>
          <Link href="/discuss" className="inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline">
            Request a lab <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
