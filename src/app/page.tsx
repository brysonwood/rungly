import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Binary,
  Blocks,
  BookOpen,
  Braces,
  CheckCircle2,
  ChevronRight,
  CircuitBoard,
  Clock3,
  Code2,
  Cpu,
  Factory,
  Flame,
  Gauge,
  GraduationCap,
  Grid3X3,
  Layers,
  LineChart,
  Play,
  Radar,
  Radio,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Terminal,
  Trophy,
  Waves,
  Workflow,
  Zap,
} from "lucide-react";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, SectionHeading } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Avatar } from "@/components/site/Avatar";
import { Countdown } from "@/components/challenges/Countdown";
import { LiveLadderDemo } from "@/components/home/LiveLadderDemo";
import { problems } from "@/lib/data/problems";
import { lessons, tracks, getLessonsForTrack } from "@/lib/data/lessons";
import { scenarios } from "@/lib/data/scenarios";
import { dailyChallenge, activeWeekly, challenges } from "@/lib/data/challenges";
import { companies, getRankedUsers, globalStats, tierForRating, users } from "@/lib/data/users";
import { cn, formatNumber } from "@/lib/utils";

export default function HomePage() {
  const featured = ["seal-in-motor-starter", "conveyor-jam-recovery", "debounce-noisy-sensor", "traffic-light-sequencer", "tank-level-hysteresis"]
    .map((slug) => problems.find((problem) => problem.slug === slug))
    .filter((problem): problem is NonNullable<typeof problem> => Boolean(problem));
  const leaders = getRankedUsers().slice(0, 5);

  return (
    <div className="overflow-hidden">
      <section className="relative border-b border-line">
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:gap-12 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[11px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Public beta
              <span className="text-line">·</span>
              <span className="text-ink">Allen-Bradley + AutomationDirect</span>
            </div>
            <h1 className="mt-6 max-w-2xl text-balance font-display text-[48px] font-normal leading-[0.98] tracking-[-0.025em] text-ink sm:text-[68px] lg:text-[76px]">
              Master the logic
              <br />
              <span className="text-accent-bright">that runs the world.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              Practice real PLC problems, debug ladder logic and Structured Text, and operate live
              plants — in a browser workspace built around the way controls engineers actually work.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/problems" className={buttonStyles("primary", "lg")}>
                Start solving <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/scenarios" className={buttonStyles("outline", "lg")}>
                <Play className="h-4 w-4" /> Open scenario labs
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> Deterministic scan engine
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> Hardware-aware grading
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> No install
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <LiveLadderDemo />
          </div>
        </div>
        <div className="border-t border-line bg-panel/60">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-[10px] text-faint sm:px-6">
            <span className="font-medium uppercase tracking-[0.16em]">Supported in the workspace</span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {["Allen-Bradley Logix", "AutomationDirect", "HMI design", "SCADA", "MES", "Python + SQL", "Ladder + ST", "FBD · SFC · IL"].map((item) => (
                <span key={item} className="font-mono uppercase tracking-[0.12em] text-muted">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Live problems", value: problems.length, hint: "Ladder · ST · FBD · SFC · IL", icon: BoxesIcon },
            { label: "Learning tracks", value: tracks.length, hint: `${lessons.length} lessons · ${lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)} min`, icon: BookOpen },
            { label: "Scenario labs", value: scenarios.length, hint: "guided plant sims", icon: Radar },
            { label: "Challenges", value: challenges.length, hint: `${challenges.filter((challenge) => challenge.kind === "weekly").length} weekly · 1 daily`, icon: Trophy },
          ].map((stat) => (
            <div
              key={stat.label}
              className="group relative overflow-hidden rounded-xl border border-line bg-panel p-4 transition hover:border-lineStrong"
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">{stat.label}</p>
                <stat.icon className="h-3.5 w-3.5 text-accent/50" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{stat.value}</p>
              <p className="mt-0.5 text-[10px] text-faint">{stat.hint}</p>
              <span className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent opacity-0 transition group-hover:opacity-100" />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <SectionHeading
          eyebrow="Built for the plant floor"
          title="Everything LeetCode has. Rebuilt for controls."
          description="A real editor, a real scan engine, and a grading system that understands timing, state, and the difference between a latch and a level."
          action={
            <Link href="/problems" className="inline-flex items-center gap-1 text-xs text-accent-bright hover:underline">
              Browse problem set <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-7 grid gap-3 lg:grid-cols-3">
          <Card className="relative overflow-hidden lg:row-span-2">
            <Badge tone="emerald">
              <Zap className="h-3 w-3" /> Scan-cycle grading
            </Badge>
            <h3 className="mt-3 text-lg font-semibold tracking-tight text-ink">
              Not a function. A running controller.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Rungly executes your logic at a deterministic 10 ms scan. Tests assert I/O over time,
              catch a one-scan overlap, and fail a timer that fires 10 ms early.
            </p>
            <div className="mt-5 rounded-xl border border-line bg-surface p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[8px] text-faint">
                <span>Motor_Run</span>
                <span className="text-accent-bright/70">sealed</span>
              </div>
              <svg viewBox="0 0 260 54" className="w-full">
                <path
                  d="M0 42 H50 V12 H150 V42 H205 V12 H260"
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth="2"
                />
                <path d="M0 42 H50 V12 H150 V42 H205 V12 H260 V54 H0 Z" fill="rgb(var(--accent))" opacity="0.06" />
                {[0, 52, 104, 156, 208, 260].map((x) => (
                  <line key={x} x1={x} y1="0" x2={x} y2="54" stroke="rgb(var(--line))" strokeDasharray="2 4" />
                ))}
              </svg>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[9px]">
              {[
                { label: "avg scan", value: "11.2 µs" },
                { label: "hidden cases", value: "50" },
                { label: "watchdog", value: "200k ops" },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-surface/50 p-2">
                  <p className="text-faint">{item.label}</p>
                  <p className="mt-0.5 text-ink">{item.value}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <Badge tone="cyan">Modern ladder IDE</Badge>
                <h3 className="mt-3 text-base font-semibold text-ink">Draw it. Type it. Run it.</h3>
              </div>
              <CircuitBoard className="h-4 w-4 text-cyan/80" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Keyboard-first rung editing, inline tag creation, branches, neutral text, and live
              green power flow.
            </p>
            <div className="mt-4 space-y-1.5 rounded-lg border border-line bg-surface p-2.5 font-mono text-[9px]">
              <div className="flex items-center gap-2 text-faint">
                <span className="rounded bg-panel px-1">XIC</span>
                <span className="text-accent-bright">Start_PB</span>
              </div>
              <div className="flex items-center gap-2 text-faint">
                <span className="rounded bg-panel px-1">XIO</span>
                <span className="text-ink/80">Stop_PB</span>
              </div>
              <div className="flex items-center gap-2 text-faint">
                <span className="rounded bg-panel px-1">OTE</span>
                <span className="text-accent-bright">Motor_Run</span>
              </div>
            </div>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <Badge tone="violet">Structured Text</Badge>
                <h3 className="mt-3 text-base font-semibold text-ink">A real code editor.</h3>
              </div>
              <Braces className="h-4 w-4 text-violet/80" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Monaco, custom IEC 61131-3 grammar, live tag values on hover, snippets, and scan
              diagnostics.
            </p>
            <div className="mt-4 rounded-lg border border-line bg-surface p-2.5 font-mono text-[9px] leading-relaxed">
              <p className="text-violet">CASE</p>
              <p className="pl-3 text-ink/80">State <span className="text-cyan">OF</span></p>
              <p className="pl-6 text-faint">0: Fill_Valve := TRUE;</p>
              <p className="pl-6 text-faint">1: Heater := TRUE;</p>
              <p className="pl-3 text-violet">END_CASE;</p>
            </div>
          </Card>

          <Card className="relative overflow-hidden lg:col-span-2">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Badge tone="amber">Plant in the loop</Badge>
                <h3 className="mt-3 text-base font-semibold text-ink">Watch your logic move something.</h3>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Conveyors, tanks, traffic lights, and batch mixers react to your outputs in real
                  time. Waveforms record every scan so you can see exactly where it went wrong.
                </p>
                <Link href="/scenarios" className="mt-3 inline-flex items-center gap-1 text-[11px] text-accent-bright hover:underline">
                  Open a scenario lab <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="flex-1">
                <div className="relative h-32 overflow-hidden rounded-xl border border-line bg-[#080c14]">
                  <svg viewBox="0 0 320 128" className="h-full w-full">
                    <rect x="30" y="76" width="260" height="7" rx="3" fill="#2A2238" />
                    <rect x="36" y="83" width="248" height="10" rx="5" fill="#0F1824" stroke="#26364A" />
                    {[52, 96, 140, 184, 228, 272].map((x) => (
                      <circle key={x} cx={x} cy="102" r="5" fill="#0B111A" stroke="#29394D" />
                    ))}
                    {[60, 150, 240].map((x, index) => (
                      <g key={x}>
                        <rect x={x} y="55" width="30" height="21" rx="2" fill="#664C98" stroke="#8A72C0" />
                        <path d={`M${x} 63h30`} stroke="#B8A1E3" />
                        {index === 1 ? (
                          <circle cx="165" cy="65" r="18" fill="rgb(var(--rose))" opacity="0.08" />
                        ) : null}
                      </g>
                    ))}
                    <line x1="165" y1="24" x2="165" y2="96" stroke="rgb(var(--accent))" strokeDasharray="3 4" />
                    <circle cx="165" cy="24" r="3" fill="rgb(var(--accent))" />
                    <rect x="20" y="14" width="46" height="18" rx="4" fill="rgb(var(--accent-soft))" stroke="rgb(var(--accent))" />
                    <text x="43" y="26" textAnchor="middle" fontSize="7" fill="rgb(var(--accent-bright))" fontFamily="monospace">
                      RUN
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          </Card>

          <Card className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <Badge tone="rose">Competitive</Badge>
                <h3 className="mt-3 text-base font-semibold text-ink">Earn a real rating.</h3>
              </div>
              <Trophy className="h-4 w-4 text-rose/80" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Glicko-2 tiers from Trainee to Principal Architect. Daily scans, weekly contests,
              and a leaderboard that means something.
            </p>
            <div className="mt-4 space-y-1.5">
              {["Principal Architect", "Senior Integrator", "Controls Engineer"].map((tier, index) => (
                <div key={tier} className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: ["#B8A1E3", "#C49AD8", "#8FA7E8"][index] }}
                  />
                  <span className="text-[9px] text-muted">{tier}</span>
                  <span className="ml-auto font-mono text-[8px] text-faint">
                    {[2100, 1800, 1500][index]}+
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="relative overflow-hidden lg:col-span-2">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Badge tone="neutral">Portfolio</Badge>
                <h3 className="mt-3 text-base font-semibold text-ink">Proof, not a certificate.</h3>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Every accepted solution is a public, verifiable artifact: the logic, the waveform,
                  the scan time, and the rating. Send the link in your next interview.
                </p>
                <Link href="/profile" className="mt-3 inline-flex items-center gap-1 text-[11px] text-accent-bright hover:underline">
                  See a profile <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid flex-1 grid-cols-12 gap-1">
                {Array.from({ length: 60 }).map((_, index) => (
                  <span
                    key={index}
                    className={cn(
                      "aspect-square rounded-[2px]",
                      index % 11 === 0 || index % 7 === 0
                        ? "bg-accent/40"
                        : index % 5 === 0
                          ? "bg-accent/20"
                          : "bg-line/60",
                    )}
                  />
                ))}
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Automation studio</p>
            <h2 className="mt-1 font-display text-3xl text-ink sm:text-4xl">Follow the signal.</h2>
          </div>
          <Link href="/automation" className="inline-flex items-center gap-1 text-xs font-medium text-accent-bright hover:underline">
            Explore the automation stack <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[
            { title: "HMI designer", href: "/hmi", icon: Gauge, text: "Drag controls onto a panel-sized canvas, bind them to live tags, and preview the operator screen." },
            { title: "SCADA console", href: "/scada", icon: Radio, text: "Process mimic, alarms, trends, Python, SQL, networking, and tag diagnostics." },
            { title: "Hardware view", href: "/problems/tank-level-hysteresis", icon: Cpu, text: "Controller, I/O modules, field devices, and the exact scan where your logic diverges." },
            { title: "PLC languages", href: "/languages", icon: Blocks, text: "Program FBD, SFC, and Instruction List in the same scan engine as Ladder and ST." },
            { title: "MES workbench", href: "/mes", icon: Factory, text: "Work orders, REST APIs, C#/.NET, SQL, and ERP integration in one operations layer." },
          ].map((item) => (
            <Link key={item.title} href={item.href} className="group rounded-xl border border-line bg-panel p-5 transition hover:border-lineStrong">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface">
                  <item.icon className="h-4 w-4 text-accent" />
                </span>
                <ArrowRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{item.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <div className="grid gap-3 lg:grid-cols-2">
          <Link
            href={`/challenges/${dailyChallenge.slug}`}
            className="group relative overflow-hidden rounded-2xl border border-amber/30 bg-panel p-6 transition hover:border-amber/50"
          >
            <div className="relative flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="amber">
                    <Flame className="h-3 w-3" /> Daily Scan
                  </Badge>
                  <span className="font-mono text-[9px] text-amber/80">
                    resets in <Countdown />
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-ink">{dailyChallenge.title}</h3>
                <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-muted">
                  {dailyChallenge.summary}
                </p>
                <div className="mt-4 flex items-center gap-3 font-mono text-[9px] text-faint">
                  <span>{dailyChallenge.problemSlugs.length} problem</span>
                  <span className="h-3 w-px bg-line" />
                  <span>{formatNumber(dailyChallenge.participants)} participants</span>
                  <span className="h-3 w-px bg-line" />
                  <span className="text-amber">+15 rating</span>
                </div>
              </div>
              <Flame className="h-8 w-8 text-amber/60 transition group-hover:text-amber" />
            </div>
            <div className="relative mt-5 flex items-center justify-between border-t border-amber/15 pt-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-amber">
                <Play className="h-3 w-3" /> Solve today&apos;s scan
              </span>
              <ArrowRight className="h-4 w-4 text-amber transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href={`/challenges/${activeWeekly.slug}`}
            className="group relative overflow-hidden rounded-2xl border border-accent/30 bg-panel p-6 transition hover:border-accent/50"
          >
            <div className="relative flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="emerald">
                    <Swords className="h-3 w-3" /> Weekly Contest
                  </Badge>
                  <span className="font-mono text-[9px] text-accent-bright/80">
                    starts in <Countdown kind="weekly" />
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-ink">{activeWeekly.title}</h3>
                <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-muted">
                  {activeWeekly.subtitle} Rated, 90 minutes, four problems from relay logic to an
                  expert-level safety fault.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {activeWeekly.problemSlugs.map((slug) => {
                    const problem = problems.find((item) => item.slug === slug);
                    return problem ? (
                      <span
                        key={slug}
                        className="rounded border border-line bg-surface/60 px-1.5 py-0.5 font-mono text-[8px] text-muted"
                      >
                        {problem.title}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
              <Swords className="h-8 w-8 text-accent/60 transition group-hover:text-accent" />
            </div>
            <div className="relative mt-5 flex items-center justify-between border-t border-accent/15 pt-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-accent-bright">
                <Trophy className="h-3 w-3" /> {activeWeekly.reward}
              </span>
              <ArrowRight className="h-4 w-4 text-accent-bright transition group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <SectionHeading
          eyebrow="Problem set"
          title="Start with the patterns that matter"
          description="Seal-ins, jam recovery, debounce filters, sequencers, and process loops. Each problem ships with visible and hidden scan-cycle tests."
          action={
            <Link href="/problems" className="inline-flex items-center gap-1 text-xs text-accent-bright hover:underline">
              All {problems.length} problems <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-5 overflow-hidden rounded-xl border border-line bg-panel/50">
          <div className="hidden grid-cols-[1fr_150px_110px_90px_30px] gap-3 border-b border-line bg-surface/60 px-4 py-2 font-mono text-[8px] uppercase tracking-wider text-faint sm:grid">
            <span>Problem</span>
            <span>Patterns</span>
            <span>Difficulty</span>
            <span>Acceptance</span>
            <span />
          </div>
          {featured.map((problem, index) => (
            <Link
              key={problem.slug}
              href={`/problems/${problem.slug}`}
              className={cn(
                "group grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-surface sm:grid-cols-[1fr_150px_110px_90px_30px]",
                index !== featured.length - 1 && "border-b border-line/60",
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-surface font-mono text-[8px] text-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-ink group-hover:text-accent-bright">
                      {problem.title}
                    </span>
                    {problem.daily ? <Badge tone="amber">Daily</Badge> : null}
                  </div>
                  <p className="truncate font-mono text-[8.5px] text-faint">
                    {problem.tags.filter((tag) => tag.scope !== "SYSTEM").length} tags · {problem.points} pts
                  </p>
                </div>
              </div>
              <div className="hidden flex-wrap gap-1 sm:flex">
                {problem.categories.slice(0, 2).map((category) => (
                  <span key={category} className="rounded bg-surface px-1.5 py-0.5 text-[8px] text-muted">
                    {category}
                  </span>
                ))}
              </div>
              <div className="hidden sm:block">
                <DifficultyBadge difficulty={problem.difficulty} />
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <div className="h-1 w-12 overflow-hidden rounded-full bg-line/60">
                    <div className="h-full rounded-full bg-accent/50" style={{ width: `${problem.acceptance}%` }} />
                  </div>
                  <span className="font-mono text-[8.5px] text-faint">{problem.acceptance.toFixed(0)}%</span>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-faint transition group-hover:translate-x-0.5 group-hover:text-accent-bright" />
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <SectionHeading
          eyebrow="Learn the pattern"
          title="Tracks, not a pile of trivia"
          description="Short, high-signal lessons written by people who have commissioned actual machines. Each track ends with problems that use the pattern."
          action={
            <Link href="/learn" className="inline-flex items-center gap-1 text-xs text-accent-bright hover:underline">
              All tracks <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-6 grid gap-3 lg:grid-cols-3">
          {tracks.map((track) => {
            const trackLessons = getLessonsForTrack(track.slug);
            const accent =
              track.accent === "cyan"
                ? "text-cyan border-cyan/20 bg-cyan/[0.05]"
                : track.accent === "amber"
                  ? "text-amber border-amber/20 bg-amber/[0.05]"
                  : track.accent === "violet"
                    ? "text-violet border-violet/20 bg-violet/[0.05]"
                    : "text-accent-bright border-accent/20 bg-accent/[0.05]";
            return (
              <Link
                key={track.slug}
                href={`/learn?track=${track.slug}`}
                className="group relative overflow-hidden rounded-xl border border-line bg-panel/60 p-5 transition hover:-translate-y-0.5 hover:border-lineStrong hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <span className={cn("rounded-md border px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider", accent)}>
                    {track.level}
                  </span>
                  <GraduationCap className="h-4 w-4 text-faint" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink group-hover:text-accent-bright">
                  {track.title}
                </h3>
                <p className="mt-1.5 min-h-[48px] text-[11px] leading-relaxed text-muted">{track.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
                  <span className="font-mono text-[8.5px] text-faint">
                    {trackLessons.length} lessons · {track.minutes} min
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[8.5px] text-accent-bright/80">
                    <BookOpen className="h-3 w-3" /> {track.badge}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="mt-3 overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-r from-accent/[0.08] via-panel to-panel p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge tone="emerald">Study plan</Badge>
                <span className="font-mono text-[8.5px] text-faint">{problems.length} live problems · expanding weekly</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-ink">Rungly 75</h3>
              <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-muted">
                The essential controls patterns, curated into one path: bit logic, timers, state
                machines, analog, fault handling, and the commissioning-nightmare tier.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-32">
                <div className="flex items-center justify-between font-mono text-[8px] text-faint">
                  <span>preview</span>
                  <span>8 / 75</span>
                </div>
                <Progress value={(8 / 75) * 100} className="mt-1.5" />
              </div>
              <Link href="/learn" className={buttonStyles("primary", "md")}>
                Open track <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <SectionHeading
          eyebrow="Scenario labs"
          title="Break it, then fix it."
          description="Guided, open-ended labs with a live plant. The test sequence injects a fault and checks whether your logic survives it."
          action={
            <Link href="/scenarios" className="inline-flex items-center gap-1 text-xs text-accent-bright hover:underline">
              All labs <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {scenarios.map((scenario) => (
            <Link
              key={scenario.slug}
              href={`/scenarios/${scenario.slug}`}
              className="group relative overflow-hidden rounded-xl border border-line bg-panel/60 p-5 transition hover:border-lineStrong hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <DifficultyBadge difficulty={scenario.difficulty} />
                    <span className="font-mono text-[8.5px] text-faint">{scenario.minutes} min</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-ink group-hover:text-accent-bright">
                    {scenario.title}
                  </h3>
                  <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-muted">{scenario.summary}</p>
                </div>
                {scenario.plant === "CONVEYOR" ? (
                  <Binary className="h-5 w-5 text-cyan/70" />
                ) : (
                  <Waves className="h-5 w-5 text-cyan/70" />
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {scenario.objectives.map((objective) => (
                  <span
                    key={objective.id}
                    className="inline-flex items-center gap-1 rounded border border-line bg-surface/50 px-1.5 py-0.5 text-[8px] text-faint"
                  >
                    <Target className="h-2.5 w-2.5 text-accent/60" /> {objective.label}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
                <span className="font-mono text-[8.5px] text-faint">+{scenario.reward} XP · guided plant</span>
                <span className="inline-flex items-center gap-1 text-[10px] text-accent-bright">
                  Open lab <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
        <div className="grid gap-3 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-xl border border-line bg-panel/60 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-accent-bright">
                  Global leaderboard
                </p>
                <h2 className="mt-2 text-xl font-semibold text-ink">The best in the plant</h2>
              </div>
              <Link href="/leaderboard" className="text-[10px] text-faint hover:text-ink">
                view all <ChevronRight className="inline h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 divide-y divide-line/60">
              {leaders.map((user, index) => {
                const tier = tierForRating(user.rating);
                return (
                  <Link
                    key={user.username}
                    href={`/profile/${user.username}`}
                    className="flex items-center gap-3 py-2.5 transition hover:bg-surface"
                  >
                    <span className="w-4 text-right font-mono text-[9px] text-faint">{index + 1}</span>
                    <Avatar name={user.name} gradient={user.gradient} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-ink">{user.name}</p>
                      <p className="truncate font-mono text-[8.5px] text-faint">{user.company}</p>
                    </div>
                    <span className={cn("hidden rounded-full border px-1.5 py-0.5 font-mono text-[7.5px] sm:inline", tier.chip)}>
                      {tier.name}
                    </span>
                    <span className="font-mono text-[10px] text-ink">{user.rating}</span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-[8px] text-amber">
                      <Flame className="h-2.5 w-2.5" /> {user.streak}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-line bg-panel p-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-violet">From the community</p>
            <blockquote className="mt-3 text-sm font-medium leading-relaxed text-ink">
              “The waveform grader caught a one-scan overlap in my traffic light that I never would
              have seen in Studio 5000 without a logic analyzer.”
            </blockquote>
            <div className="mt-4 flex items-center gap-2.5">
              <Avatar name="Priya Raman" gradient="from-violet-300 to-fuchsia-500" size="sm" />
              <div>
                <p className="text-[10px] text-ink">Priya Raman</p>
                <p className="font-mono text-[8px] text-faint">Controls Engineer · Meridian Foods</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 font-mono text-[8px]">
              <div>
                <p className="text-faint">avg scan</p>
                <p className="mt-0.5 text-ink">14.2 µs</p>
              </div>
              <div>
                <p className="text-faint">submissions</p>
                <p className="mt-0.5 text-ink">1.28M</p>
              </div>
              <div>
                <p className="text-faint">acceptance</p>
                <p className="mt-0.5 text-ink">54.3%</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface px-6 py-10 sm:px-10">
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent-bright">
                Your next controls role starts here
              </p>
              <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                One scan at a time.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Join thousands of controls engineers sharpening the patterns they use on real
                machines. Free to start. No install. No sales call.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/problems" className={buttonStyles("primary", "lg")}>
                <Zap className="h-4 w-4" /> Start solving
              </Link>
              <Link href="/learn" className={buttonStyles("outline", "lg")}>
                <BookOpen className="h-4 w-4" /> Browse lessons
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function BoxesIcon({ className }: { className?: string }) {
  return <Layers className={className} />;
}
