import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Blocks,
  Boxes,
  Cpu,
  Factory,
  Gauge,
  Monitor,
  Network,
  Radio,
  ShieldCheck,
  Siren,
  Wrench,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Automation",
  description: "PLC programming, HMI design, SCADA operations, MES integration, and hardware diagnostics in one platform.",
};

const areas = [
  {
    title: "HMI designer",
    href: "/hmi",
    description: "Build an operator screen from live tags, drag controls, bind properties, and preview it on a panel-sized canvas.",
    icon: Monitor,
    tag: "Operator screens",
  },
  {
    title: "SCADA console",
    href: "/scada",
    description: "Monitor a live mimic, acknowledge alarms, inspect trends, and follow tag values across the plant.",
    icon: Siren,
    tag: "Operations",
  },
  {
    title: "Hardware view",
    href: "/problems/tank-level-hysteresis",
    description: "See the controller, I/O modules, field devices, live wiring, and the first scan where your program diverges.",
    icon: Cpu,
    tag: "Problem workspace",
  },
  {
    title: "PLC languages",
    href: "/languages",
    description: "Program and test Function Block Diagram, Sequential Function Chart, and Instruction List on one scan engine.",
    icon: Blocks,
    tag: "FBD · SFC · IL",
  },
  {
    title: "MES workbench",
    href: "/mes",
    description: "Run work orders through production confirmation, SQL, REST APIs, C#/.NET services, and ERP synchronization.",
    icon: Factory,
    tag: "Work orders · ERP",
  },
];

export default function AutomationPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-16">
      <div className="max-w-3xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Automation</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl">
          The whole controls stack, not just the rung.
        </h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted">
          Practice the PLC program, then follow it through the hardware, the operator screen, the
          plant-wide SCADA system, and the MES layer that turns production into business records.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/hmi" className={buttonStyles("primary", "md")}>
            Open HMI designer <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/scada" className={buttonStyles("outline", "md")}>
            <Siren className="h-4 w-4" /> Open SCADA console
          </Link>
          <Link href="/mes" className={buttonStyles("outline", "md")}>
            <Factory className="h-4 w-4" /> Open MES workbench
          </Link>
        </div>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => (
          <Link
            key={area.title}
            href={area.href}
            className="group rounded-xl border border-line bg-panel p-5 transition hover:border-lineStrong"
          >
            <div className="flex items-start justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface">
                <area.icon className="h-5 w-5 text-accent" />
              </span>
              <Badge tone="neutral">{area.tag}</Badge>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">{area.title}</h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{area.description}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-accent-bright">
              Open <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        {[
          { title: "Signal path", text: "Field device → terminal → I/O module → tag → logic → output → operator.", icon: Radio },
          { title: "Fault isolation", text: "See the exact case, scan, tag, expected value, and actual value where the program diverges.", icon: Wrench },
          { title: "Production readiness", text: "Hardware addressing, alarm handling, trends, and HMI bindings in the same workspace.", icon: ShieldCheck },
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center gap-2">
              <item.icon className="h-4 w-4 text-faint" />
              <p className="text-[11px] font-semibold text-ink">{item.title}</p>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-2">
          <Network className="h-4 w-4 text-accent" />
          One plant model. PLC logic, HMI, SCADA, MES, and hardware diagnostics share the same tags.
        </span>
        <Link href="/problems" className="inline-flex items-center gap-1 font-medium text-accent-bright hover:underline">
          Browse problems <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
