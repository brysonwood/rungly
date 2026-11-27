# Rungly

**The LeetCode for controls engineering.** Rungly is a browser-based training ground for PLC and industrial automation engineers: solve real ladder-logic and Structured Text problems, run them against a deterministic scan-cycle simulator, drive live plant models, and compete on a leaderboard.

Live demo: [rungly.io](https://rungly.io)

## What is included

- **Problem set** — 9 production-shaped PLC problems across bit logic, timers, counters, analog scaling, state machines, safety interlocks, and an AutomationDirect Productivity2000 seal-in lab. Every problem ships with visible and hidden testcases, hints, an editorial, and reference Ladder + Structured Text solutions.
- **In-browser PLC IDE** — editable ladder diagram with branches, inline instruction editing, undo/redo, operand autocomplete, and a neutral-text import/export format. Structured Text gets Monaco with a custom PLC grammar, hover docs, completion, and inline diagnostics. The interface switches cleanly between light and dark themes.
- **Hardware view** — every problem exposes the controller, I/O modules, terminal addresses, field devices, live values, plant mimic, execution path, and the first case/scan/tag where the program diverges.
- **Accounts and profiles** — local demo sign-in, account creation, editable name/bio/title/company/location/links, public profile, rating graph, global rank, difficulty breakdown, submission heatmap, badges, and usage metrics.
- **Deterministic simulator** — 10 ms scan loop with real Allen-Bradley-style semantics: XIC/XIO/OTE/OTL/OTU, TON/TOF/RTO, CTU/CTD/RES, MOV/ADD/SUB/MUL/DIV/MOD/SCP, comparison and limit instructions, first-scan `S:FS`, branch power flow, and a scan watchdog. AutomationDirect controllers use the same ladder semantics with X/Y/V-style addressing in the hardware view.
- **Grading** — testbench runner with warm-up, step-based I/O forcing, assertion scoring, scan-time measurement, tag footprint, and verdicts (`Accepted`, `Wrong Answer`, `Runtime Error`, `Compile Error`). Run the whole suite with `npm run verify`.
- **Live plants** — conveyor, tank, traffic intersection, and mixer visualisers react to real tag values while the program scans.
- **Scenario labs** — guided fault-injection labs with objectives, a live console, plant controls, and a reference solution. Two labs are live: packaging jam recovery and buffer tank control.
- **Learning tracks** — 4 lessons across relay logic, timers, scan cycles, and analog signals, with inline quizzes and links into the problem set.
- **HMI designer** — drag widgets onto a panel-sized canvas, bind them to live tags, edit properties, and preview the operator screen.
- **SCADA console** — plant mimic, OEE/throughput KPIs, active alarms with acknowledgement, trends, controller health, and a live tag browser.
- **Challenges** — daily scan and weekly contest formats with countdowns, weighted scoring, standings, rules, and a contest timer.
- **Profile and community** — rating graph, submission heatmap, badges, solved portfolio, discussion threads with replies and compose flow.
- **Design system** — warm, light-first interface inspired by editorial product design and coding practice sites, with a dark mode, command palette (`Cmd/Ctrl+K`), responsive layouts, keyboard-friendly ladder editing, toasts, and accessible focus states.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 App Router |
| UI | React 19, TypeScript, Tailwind CSS 3 |
| Editors | Custom SVG/HTML ladder editor, Monaco Structured Text editor |
| State | Zustand with localStorage persistence |
| Content | Typed local data modules (problems, lessons, scenarios, challenges, users) |
| Icons | lucide-react |
| Verification | `tsx` + the Rungly PLC testbench |

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run typecheck   # TypeScript
npm run build       # production build
npm run verify      # run every reference solution against its hidden tests
```

`npm run verify` is the authoritative check for the simulator and problem content. It asserts that every provided Ladder/Structured Text solution passes all testcases and that each starter fails at least one case.

## Project map

```
src/
  app/                     routes: home, problems, learn, scenarios, challenges,
                           leaderboard, profile, account, login, signup,
                           automation, hmi, scada, discuss, not-found
  components/
    ladder/                LadderView renderer + LadderEditor
    workspace/             problem workspace, testbench, hardware, waveform, plants, tags
    automation/            HMI designer + SCADA console
    account/               sign-in, sign-up, settings, usage
    scenario/              guided scenario runner
    learn/ challenges/     lessons, contest pages
    leaderboard/ profile/  ratings, heatmap, standings
    community/             discussion board
    home/ site/ ui/        marketing sections, chrome, design primitives
  lib/
    plc/                   types, instruction catalogue, ladder evaluator,
                           neutral parser, ST lexer/parser/interpreter, runtime,
                           testbench, ladder-editing utilities
    data/                  typed content and seeded demo data
    hooks/                 scan-loop and ladder-history hooks
    store/                 persisted progress and account stores
scripts/verify-problems.ts headless content/simulator verification
```

## Simulator notes

The runtime is intentionally deterministic: a program is compiled once, then executed scan-by-scan at a 10 ms scan time. Testbenches advance virtual time in explicit steps; timers accumulate against that virtual clock rather than wall-clock time. Branch power flow is evaluated left-to-right with parallel branch merging, and `S:FS` is true only on the first scan.

Structured Text supports assignment, arithmetic/comparison/logical expressions, `IF/ELSIF/ELSE`, and the `TON(timer, preset, condition)` / `CTU(counter, preset, condition)` call forms used by the reference solutions.

## Demo scope

Rungly currently runs fully client-side. Accounts, profiles, progress, and community data are local demo state backed by `localStorage`; submissions, drafts, and profile edits survive reloads on the same browser. There is no backend, database, or live judge yet. The data modules and stores are structured so a real API, Postgres database, and server-side judge can replace them without rewriting the workspace UI. Account progress is shared in this local demo; production would scope progress to the authenticated user.

## Author

Built by [Bryson Wood](https://github.com/brysonwood).
