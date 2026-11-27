import type { LadderRung, TestCase } from "../plc/types";
import { branch, ins, rung, step, tagDef } from "./builders";

export type Difficulty = "Easy" | "Medium" | "Hard" | "Expert";
export type PlantKind = "NONE" | "CONVEYOR" | "TANK" | "TRAFFIC" | "MIXER";

export interface ProblemSolution {
  LADDER?: LadderRung[];
  STRUCTURED_TEXT?: string;
}

export interface Problem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  categories: string[];
  industries: string[];
  summary: string;
  description: string;
  tags: ReturnType<typeof tagDef>[];
  hints: string[];
  editorial: string;
  starter: {
    LADDER: LadderRung[];
    STRUCTURED_TEXT: string;
  };
  solution: ProblemSolution;
  tests: TestCase[];
  plant: PlantKind;
  controller?: string;
  acceptance: number;
  solves: number;
  scanBenchmarkUs: number;
  points: number;
  daily?: boolean;
}

const sealInTags = [
  tagDef("Start_PB", "BOOL", "INPUT", {
    description: "Momentary start pushbutton (NO).",
  }),
  tagDef("Stop_PB", "BOOL", "INPUT", {
    description: "Momentary stop pushbutton. TRUE = pressed.",
  }),
  tagDef("Motor_Run", "BOOL", "OUTPUT", {
    description: "Conveyor drive run command.",
  }),
];

const sealIn: Problem = {
  slug: "seal-in-motor-starter",
  title: "Seal-In Motor Starter",
  difficulty: "Easy",
  categories: ["Bitwise & Relay Logic"],
  industries: ["Packaging", "Material Handling", "Food & Beverage"],
  summary:
    "Build the canonical self-holding circuit: a start/stop station that keeps a conveyor running after the operator lets go.",
  description: `## The brief

A conveyor drive must latch on when an operator taps **Start**, and stay running after the button is released. **Stop** must always break the seal. The drive must never restart on its own when Stop is released.

This is the **seal-in** (self-holding) circuit — the single most common pattern in industrial controls. Every controls engineer has drawn it a thousand times. Get the muscle memory right.

## Success criteria

- \`Motor_Run\` energizes while \`Start_PB\` is held.
- \`Motor_Run\` stays TRUE after \`Start_PB\` is released.
- \`Motor_Run\` drops immediately when \`Stop_PB\` goes TRUE.
- A stop button held before start prevents the motor from starting.

## Wiring notes

The stop device is wired **normally closed** in the field, so in this tag table \`Stop_PB = TRUE\` means *pressed / stop requested*. That inversion is intentional: it fails safe when a wire breaks.

Use the hint drawer below if you get stuck — but try to draw the circuit first.`,
  tags: sealInTags,
  hints: [
    "A parallel branch around Start_PB can keep the rung alive when the button is released.",
    "Use the output tag itself (Motor_Run) as the holding contact.",
    "The stop contact belongs in series after the start/hold branch.",
  ],
  editorial: `## The pattern

A seal-in circuit puts a normally-open contact of the **output** in parallel with the **start** contact. Once the coil energizes, its own contact keeps the path alive.

\`\`\`text
        Start_PB        Stop_PB
----+----] [------+------]/[------------( ) Motor_Run
    |             |
    +--] Motor_Run+
\`\`\`

In Logix neutral text:

\`\`\`text
[XIC(Start_PB)|XIC(Motor_Run)] XIO(Stop_PB) OTE(Motor_Run)
\`\`\`

## Why this order matters

- The stop contact is **outside** the branch, so it breaks both paths.
- The holding contact is the **coil's tag**, so it represents "the drive is already running."
- On the first scan \`Motor_Run\` is FALSE, so the seal-in path is open until Start is pressed.

## Structured Text equivalent

\`\`\`text
Motor_Run := (Start_PB OR Motor_Run) AND NOT Stop_PB;
\`\`\`

The feedback term is the same idea: the current output state is part of the next output state. This is a latch expressed as a boolean equation.

## Real-world check

Always ask: *what happens on a power cycle?* This non-retentive seal-in drops out, which is the correct fail-safe behavior for a motor starter.`,
  starter: {
    LADDER: [
      rung(
        "seal-r1",
        "Start/stop station — the drive only runs while Start is held. Add the holding path.",
        ins("seal-n1", "XIC", "Start_PB"),
        ins("seal-n2", "XIO", "Stop_PB"),
        ins("seal-n3", "OTE", "Motor_Run"),
      ),
    ],
    STRUCTURED_TEXT: `(* A plain start/stop equation. It will not seal in. *)
Motor_Run := Start_PB AND NOT Stop_PB;`,
  },
  solution: {
    LADDER: [
      rung(
        "seal-sol-r1",
        "Seal-in: Start_PB in parallel with the Motor_Run holding contact, Stop_PB in series.",
        branch(
          "seal-sol-b1",
          [ins("seal-sol-n1", "XIC", "Start_PB")],
          [ins("seal-sol-n2", "XIC", "Motor_Run")],
        ),
        ins("seal-sol-n3", "XIO", "Stop_PB"),
        ins("seal-sol-n4", "OTE", "Motor_Run"),
      ),
    ],
    STRUCTURED_TEXT: `Motor_Run := (Start_PB OR Motor_Run) AND NOT Stop_PB;`,
  },
  tests: [
    {
      id: "seal-start",
      name: "Start press seals in",
      durationMs: 1200,
      steps: [
        step(100, { Start_PB: true }),
        step(240, { Start_PB: false }),
        step(300, { Start_PB: false }, { Motor_Run: true }, "Motor should stay sealed in after Start is released."),
        step(1000, undefined, { Motor_Run: true }),
      ],
    },
    {
      id: "seal-stop",
      name: "Stop breaks the latch",
      durationMs: 1800,
      steps: [
        step(100, { Start_PB: true }),
        step(250, { Start_PB: false }),
        step(400, { Stop_PB: true }, { Motor_Run: false }, "Stop must break the seal immediately."),
        step(700, { Stop_PB: false }, { Motor_Run: false }, "Releasing Stop must not restart the drive."),
        step(1200, undefined, { Motor_Run: false }),
      ],
    },
    {
      id: "seal-interlock",
      name: "Stop held before start",
      isHidden: true,
      durationMs: 1600,
      steps: [
        step(0, { Stop_PB: true }),
        step(100, { Start_PB: true }),
        step(250, undefined, { Motor_Run: false }, "Start must be blocked while Stop is held."),
        step(500, { Stop_PB: false, Start_PB: false }),
        step(700, undefined, { Motor_Run: false }),
        step(900, { Start_PB: true }),
        step(1000, { Start_PB: false }, { Motor_Run: true }, "A fresh Start press should seal in."),
      ],
    },
    {
      id: "seal-retrigger",
      name: "Rapid start pulse",
      isHidden: true,
      durationMs: 1400,
      steps: [
        step(100, { Start_PB: true }),
        step(140, { Start_PB: false }),
        step(300, { Start_PB: true }),
        step(330, { Start_PB: false }),
        step(500, undefined, { Motor_Run: true }, "A short start pulse is enough to latch the drive."),
      ],
    },
  ],
  plant: "CONVEYOR",
  controller: "Allen-Bradley Micro850",
  acceptance: 82.4,
  solves: 48213,
  scanBenchmarkUs: 11.8,
  points: 10,
  daily: true,
};

const jamTags = [
  tagDef("Run_Cmd", "BOOL", "INPUT", {
    initialValue: true,
    description: "Operator line-run command.",
  }),
  tagDef("Photo_Eye", "BOOL", "INPUT", {
    description: "TRUE when the beam is blocked (jam present).",
  }),
  tagDef("Reset_PB", "BOOL", "INPUT", { description: "Momentary fault reset." }),
  tagDef("E_Stop_OK", "BOOL", "INPUT", {
    initialValue: true,
    description: "TRUE when the safety circuit is healthy.",
  }),
  tagDef("Conveyor_Motor", "BOOL", "OUTPUT"),
  tagDef("Jam_Alarm", "BOOL", "OUTPUT"),
  tagDef("Jam_Latched", "BOOL", "LOCAL", {
    description: "Retentive jam state — must survive the sensor clearing.",
  }),
];

const jam: Problem = {
  slug: "conveyor-jam-recovery",
  title: "Conveyor Jam Recovery",
  difficulty: "Easy",
  categories: ["Fault Handling & Safety Interlocks", "Bitwise & Relay Logic"],
  industries: ["Material Handling", "Packaging"],
  summary:
    "Latch a conveyor jam, stop the belt, and require a clear photo-eye plus a deliberate reset before restart.",
  description: `## The brief

A photo-eye watches a transfer conveyor. When the beam is blocked, the line must **latch a jam**, stop the conveyor, and light the alarm stack. The alarm must stay on even after the box is removed. The operator must press **Reset** *after* the beam is clear to recover.

This is the difference between a demo and a machine that ships: a fault must be **latched**, not merely mirrored from a sensor.

## Success criteria

- Normal run: \`Conveyor_Motor\` follows \`Run_Cmd\` and \`E_Stop_OK\`.
- A blocked photo-eye sets \`Jam_Latched\` and \`Jam_Alarm\`, and stops the conveyor.
- Clearing the photo-eye does **not** clear the alarm.
- Reset only clears the jam when the photo-eye is clear.
- Releasing reset must not restart the line unless the jam is cleared.
- A dropped E-stop stops the conveyor immediately.

## I/O notes

\`Photo_Eye\` is TRUE when blocked. \`E_Stop_OK\` is TRUE when the safety circuit is healthy (fail-safe wiring).`,
  tags: jamTags,
  hints: [
    "OTL latches; OTU unlatches. An OTE driven by the sensor will not survive the sensor clearing.",
    "Gate the unlatch rung with XIO(Photo_Eye) so reset cannot be used to bypass a real jam.",
    "Use Jam_Latched as a permissive in the conveyor rung, not the raw photo-eye.",
  ],
  editorial: `## Latch, don't mirror

A sensor is not a fault. A fault is a **decision** to stop the machine that must be acknowledged. Model it explicitly.

\`\`\`text
XIC(Photo_Eye) OTL(Jam_Latched)
XIC(Reset_PB) XIO(Photo_Eye) OTU(Jam_Latched)
XIC(Run_Cmd) XIC(E_Stop_OK) XIO(Jam_Latched) OTE(Conveyor_Motor)
XIC(Jam_Latched) OTE(Jam_Alarm)
\`\`\`

## The reset interlock

The reset rung includes \`XIO(Photo_Eye)\`. Without it, an operator could hold reset and clear the fault while the conveyor is still physically blocked. That is how equipment gets damaged — and people get hurt.

## Structured Text

\`\`\`text
Jam_Latched := Jam_Latched OR Photo_Eye;
IF Reset_PB AND NOT Photo_Eye THEN
  Jam_Latched := FALSE;
END_IF;

Conveyor_Motor := Run_Cmd AND E_Stop_OK AND NOT Jam_Latched;
Jam_Alarm := Jam_Latched;
\`\`\`

The first line is a set-dominant latch. The IF is the conditional reset. This pattern scales to dozens of faults: one latch rung, one gated reset, one permissive.`,
  starter: {
    LADDER: [
      rung(
        "jam-r1",
        "Alarm follows the sensor. A real jam needs to latch.",
        ins("jam-n1", "XIC", "Photo_Eye"),
        ins("jam-n2", "OTE", "Jam_Alarm"),
      ),
      rung(
        "jam-r2",
        "Reset clears the latch — but it does not check whether the jam is actually clear.",
        ins("jam-n3", "XIC", "Reset_PB"),
        ins("jam-n4", "OTU", "Jam_Latched"),
      ),
      rung(
        "jam-r3",
        "Conveyor permissives. This uses the raw sensor, so the belt restarts as soon as the eye clears.",
        ins("jam-n5", "XIC", "Run_Cmd"),
        ins("jam-n6", "XIC", "E_Stop_OK"),
        ins("jam-n7", "XIO", "Photo_Eye"),
        ins("jam-n8", "OTE", "Conveyor_Motor"),
      ),
    ],
    STRUCTURED_TEXT: `(* The alarm does not latch and the conveyor trusts the sensor directly. *)
Jam_Alarm := Photo_Eye;
IF Reset_PB THEN
  Jam_Latched := FALSE;
END_IF;
Conveyor_Motor := Run_Cmd AND E_Stop_OK AND NOT Photo_Eye;`,
  },
  solution: {
    LADDER: [
      rung(
        "jam-sol-r1",
        "Set-dominant jam latch.",
        ins("jam-sol-n1", "XIC", "Photo_Eye"),
        ins("jam-sol-n2", "OTL", "Jam_Latched"),
      ),
      rung(
        "jam-sol-r2",
        "Reset is interlocked: the eye must be clear.",
        ins("jam-sol-n3", "XIC", "Reset_PB"),
        ins("jam-sol-n4", "XIO", "Photo_Eye"),
        ins("jam-sol-n5", "OTU", "Jam_Latched"),
      ),
      rung(
        "jam-sol-r3",
        "Run permissives use the latched fault.",
        ins("jam-sol-n6", "XIC", "Run_Cmd"),
        ins("jam-sol-n7", "XIC", "E_Stop_OK"),
        ins("jam-sol-n8", "XIO", "Jam_Latched"),
        ins("jam-sol-n9", "OTE", "Conveyor_Motor"),
      ),
      rung(
        "jam-sol-r4",
        "Alarm stack follows the latched state.",
        ins("jam-sol-n10", "XIC", "Jam_Latched"),
        ins("jam-sol-n11", "OTE", "Jam_Alarm"),
      ),
    ],
    STRUCTURED_TEXT: `Jam_Latched := Jam_Latched OR Photo_Eye;

IF Reset_PB AND NOT Photo_Eye THEN
  Jam_Latched := FALSE;
END_IF;

Conveyor_Motor := Run_Cmd AND E_Stop_OK AND NOT Jam_Latched;
Jam_Alarm := Jam_Latched;`,
  },
  tests: [
    {
      id: "jam-normal",
      name: "Normal run",
      durationMs: 1000,
      steps: [step(100, undefined, { Conveyor_Motor: true, Jam_Alarm: false })],
    },
    {
      id: "jam-trip",
      name: "Jam stops belt and alarms",
      durationMs: 1600,
      steps: [
        step(100, { Photo_Eye: true }),
        step(200, undefined, { Conveyor_Motor: false, Jam_Alarm: true }),
        step(900, undefined, { Jam_Alarm: true }),
      ],
    },
    {
      id: "jam-latched",
      name: "Jam stays latched after sensor clears",
      durationMs: 2200,
      steps: [
        step(100, { Photo_Eye: true }),
        step(500, { Photo_Eye: false }),
        step(800, undefined, {
          Conveyor_Motor: false,
          Jam_Alarm: true,
        }, "Clearing the eye must not clear a latched jam."),
      ],
    },
    {
      id: "jam-reset",
      name: "Reset requires a clear eye",
      durationMs: 3000,
      steps: [
        step(100, { Photo_Eye: true }),
        step(300, { Reset_PB: true }),
        step(400, undefined, { Jam_Alarm: true }, "Reset must be ignored while the eye is blocked."),
        step(600, { Reset_PB: false }),
        step(700, { Photo_Eye: false }),
        step(800, { Reset_PB: true }),
        step(900, { Reset_PB: false }),
        step(1000, undefined, {
          Jam_Alarm: false,
          Conveyor_Motor: true,
        }, "A valid reset should clear the alarm and let the line run."),
      ],
    },
    {
      id: "jam-estop",
      name: "E-stop drops the drive",
      isHidden: true,
      durationMs: 1600,
      steps: [
        step(500, { E_Stop_OK: false }),
        step(600, undefined, { Conveyor_Motor: false }),
        step(800, { E_Stop_OK: true }),
        step(900, undefined, { Conveyor_Motor: true }),
      ],
    },
    {
      id: "jam-no-bypass",
      name: "Reset bypass attempt",
      isHidden: true,
      durationMs: 2400,
      steps: [
        step(100, { Reset_PB: true }),
        step(200, { Photo_Eye: true }),
        step(600, { Photo_Eye: false }),
        step(700, { Reset_PB: false }),
        step(900, undefined, {
          Jam_Alarm: false,
          Conveyor_Motor: true,
        }, "A reset held through the clear should legitimately recover the line."),
      ],
    },
  ],
  plant: "CONVEYOR",
  controller: "Allen-Bradley CompactLogix 5380",
  acceptance: 57.2,
  solves: 18430,
  scanBenchmarkUs: 14.6,
  points: 20,
};

const debounceTags = [
  tagDef("Raw_Sensor", "BOOL", "INPUT", { description: "Noisy photoelectric sensor." }),
  tagDef("Sensor_Stable", "BOOL", "OUTPUT", { description: "Debounced, stable sensor state." }),
  tagDef("Debounce_Timer", "TIMER", "LOCAL", {
    description: "250 ms on-delay filter.",
  }),
];

const debounce: Problem = {
  slug: "debounce-noisy-sensor",
  title: "Debounce a Noisy Sensor",
  difficulty: "Medium",
  categories: ["Timers & Counters", "Fault Handling & Safety Interlocks"],
  industries: ["Automotive", "Packaging", "Food & Beverage"],
  summary:
    "Filter a chattering photo-eye so a 250 ms stable signal is required before the machine believes it.",
  description: `## The brief

A photo-eye on a fast indexing conveyor chatters every time a reflective label crosses the beam. The PLC sees 20–80 ms pulses that are not real parts. Your job: only report the sensor as valid after it has been continuously TRUE for **250 ms**.

Use the provided \`Debounce_Timer\` (TIMER) and \`Raw_Sensor\` input. Drive \`Sensor_Stable\`.

## Success criteria

- A high pulse shorter than 250 ms never sets \`Sensor_Stable\`.
- A continuously high signal sets \`Sensor_Stable\` after 250 ms and keeps it on.
- When the raw input drops, \`Sensor_Stable\` drops on the next scan.
- Short dropouts reset the filter — the next rising edge must earn a fresh 250 ms.

## Why this is a real problem

Debounce is not optional polish. A false photo-eye edge can trip a registration fault, reject a good part, or fire a knife at the wrong time. The filter is safety-adjacent logic.`,
  tags: debounceTags,
  hints: [
    "A TON with a 250 ms preset is the filter. Its .DN bit is your stable signal.",
    "Do not write Sensor_Stable from the raw input anywhere else — only from the timer done bit.",
    "The timer's accumulated value resets automatically when its input is false.",
  ],
  editorial: `## The on-delay filter

\`\`\`text
XIC(Raw_Sensor) TON(Debounce_Timer,250)
XIC(Debounce_Timer.DN) OTE(Sensor_Stable)
\`\`\`

The TON instruction is scanned every cycle. While the raw input is TRUE, \`.ACC\` accumulates scan time. Any FALSE scan clears \`.ACC\` and \`.DN\`. That is exactly the "must be stable" behavior we want.

\`\`\`text
TON(Debounce_Timer, 250, Raw_Sensor);
Sensor_Stable := Debounce_Timer.DN;
\`\`\`

## Choosing the preset

- Too short: noise passes through.
- Too long: you miss real parts and add latency to the machine cycle.
- Rule of thumb: 2–3× the longest expected noise pulse, and shorter than the shortest legitimate event.

## Going further

For a filter that is symmetric (debounce both edges), use one timer for the ON delay and a second TOF for the OFF delay. For analog noise, use a moving average or a first-order filter instead.`,
  starter: {
    LADDER: [
      rung(
        "deb-r1",
        "Filter preset is too short — 50 ms noise will still get through.",
        ins("deb-n1", "XIC", "Raw_Sensor"),
        ins("deb-n2", "TON", "Debounce_Timer", "50"),
      ),
      rung(
        "deb-r2",
        "Stable output comes from the timer done bit.",
        ins("deb-n3", "XIC", "Debounce_Timer.DN"),
        ins("deb-n4", "OTE", "Sensor_Stable"),
      ),
    ],
    STRUCTURED_TEXT: `(* 50 ms is not enough for this sensor. *)
TON(Debounce_Timer, 50, Raw_Sensor);
Sensor_Stable := Debounce_Timer.DN;`,
  },
  solution: {
    LADDER: [
      rung(
        "deb-sol-r1",
        "250 ms on-delay filter.",
        ins("deb-sol-n1", "XIC", "Raw_Sensor"),
        ins("deb-sol-n2", "TON", "Debounce_Timer", "250"),
      ),
      rung(
        "deb-sol-r2",
        "Publish the filtered state.",
        ins("deb-sol-n3", "XIC", "Debounce_Timer.DN"),
        ins("deb-sol-n4", "OTE", "Sensor_Stable"),
      ),
    ],
    STRUCTURED_TEXT: `TON(Debounce_Timer, 250, Raw_Sensor);
Sensor_Stable := Debounce_Timer.DN;`,
  },
  tests: [
    {
      id: "deb-chatter",
      name: "Ignores short chatter",
      durationMs: 1200,
      steps: [
        step(100, { Raw_Sensor: true }),
        step(150, { Raw_Sensor: false }),
        step(250, { Raw_Sensor: true }),
        step(300, { Raw_Sensor: false }),
        step(400, { Raw_Sensor: true }),
        step(450, { Raw_Sensor: false }),
        step(550, { Raw_Sensor: true }),
        step(600, { Raw_Sensor: false }),
        step(700, undefined, { Sensor_Stable: false }, "Chatter must not reach the stable output."),
      ],
    },
    {
      id: "deb-stable",
      name: "Accepts a stable signal",
      durationMs: 1600,
      steps: [
        step(100, { Raw_Sensor: true }),
        step(300, undefined, { Sensor_Stable: false }, "Filter must not fire before 250 ms."),
        step(380, undefined, { Sensor_Stable: true }, "A stable input should pass after 250 ms."),
        step(1200, undefined, { Sensor_Stable: true }),
      ],
    },
    {
      id: "deb-drop",
      name: "Drops when the input opens",
      isHidden: true,
      durationMs: 1400,
      steps: [
        step(100, { Raw_Sensor: true }),
        step(500, undefined, { Sensor_Stable: true }),
        step(600, { Raw_Sensor: false }),
        step(620, undefined, { Sensor_Stable: false }, "A false input must clear the filter immediately."),
      ],
    },
    {
      id: "deb-restart",
      name: "Dropout requires a fresh delay",
      isHidden: true,
      durationMs: 1800,
      steps: [
        step(100, { Raw_Sensor: true }),
        step(500, undefined, { Sensor_Stable: true }),
        step(600, { Raw_Sensor: false }),
        step(650, { Raw_Sensor: true }),
        step(800, undefined, { Sensor_Stable: false }, "The filter restarted; 150 ms is not enough."),
        step(920, undefined, { Sensor_Stable: true }),
      ],
    },
  ],
  plant: "CONVEYOR",
  controller: "AutomationDirect Productivity2000",
  acceptance: 49.8,
  solves: 9420,
  scanBenchmarkUs: 12.1,
  points: 25,
};

const trafficTags = [
  tagDef("Enable", "BOOL", "INPUT", { initialValue: true, description: "Intersection enable." }),
  tagDef("Red", "BOOL", "OUTPUT"),
  tagDef("Yellow", "BOOL", "OUTPUT"),
  tagDef("Green", "BOOL", "OUTPUT"),
  tagDef("Cycle_Time", "DINT", "LOCAL", {
    initialValue: 0,
    description: "Milliseconds into the 6-second cycle (ST path).",
  }),
  tagDef("T_Red", "TIMER", "LOCAL"),
  tagDef("T_Green", "TIMER", "LOCAL"),
  tagDef("T_Yellow", "TIMER", "LOCAL"),
];

const traffic: Problem = {
  slug: "traffic-light-sequencer",
  title: "Traffic Light Sequencer",
  difficulty: "Hard",
  categories: ["State Machines & Sequencing", "Timers & Counters"],
  industries: ["Infrastructure", "Material Handling"],
  summary:
    "Sequence a red / green / yellow intersection: 3 s red, 2 s green, 1 s yellow, repeat forever with no overlapping lamps.",
  description: `## The brief

Build a deterministic traffic light cycle:

| Phase | Lamp | Duration |
| --- | --- | --- |
| 1 | Red | 3000 ms |
| 2 | Green | 2000 ms |
| 3 | Yellow | 1000 ms |

Then repeat. Exactly one lamp may be on at any time. On the first scan, the light must start **Red**.

You can solve this in Ladder with a chain of timers, or in Structured Text with a cycle timer. Both are valid. The testbench only cares about the outputs.

## Success criteria

- At startup, Red is on and the other lamps are off.
- Green turns on at ~3 s, Yellow at ~5 s, Red again at ~6 s.
- The cycle repeats indefinitely.
- No two lamps are ever on at the same time.

## Constraints

- Use \`Enable\` as a master permissive. When it is FALSE, freeze the current phase (outputs hold).
- Scan time is 10 ms. Do not assume 1 ms resolution.

There is a clean solution in both languages. The ST version is shorter; the Ladder version is closer to how a maintenance tech will read it.`,
  tags: trafficTags,
  hints: [
    "A single cycle timer (0–6000 ms) makes the lamp truth table trivial.",
    "Ladder: T_Red.DN moves to green, T_Green.DN moves to yellow, T_Yellow.DN moves back to red and resets all timers.",
    "Reset timers on the same scan you leave a phase, or they will immediately time out again.",
  ],
  editorial: `## The clean ST solution

\`\`\`text
IF S:FS THEN
  Cycle_Time := 0;
END_IF;

IF Enable THEN
  Cycle_Time := Cycle_Time + 10;
  IF Cycle_Time >= 6000 THEN
    Cycle_Time := 0;
  END_IF;
END_IF;

Red := Cycle_Time < 3000;
Green := Cycle_Time >= 3000 AND Cycle_Time < 5000;
Yellow := Cycle_Time >= 5000;
\`\`\`

The three assignments are mutually exclusive by construction. That is the entire safety argument for lamp overlap: the intervals are disjoint.

## Ladder approach

\`\`\`text
XIC(S:FS) OTL(Red)
XIC(Enable) XIC(Red) TON(T_Red,3000)
XIC(T_Red.DN) OTU(Red)
XIC(T_Red.DN) OTL(Green)
XIC(Enable) XIC(Green) TON(T_Green,2000)
XIC(T_Green.DN) OTU(Green)
XIC(T_Green.DN) OTL(Yellow)
XIC(Enable) XIC(Yellow) TON(T_Yellow,1000)
XIC(T_Yellow.DN) OTU(Yellow)
XIC(T_Yellow.DN) OTL(Red)
XIC(T_Yellow.DN) RES(T_Red)
XIC(T_Yellow.DN) RES(T_Green)
XIC(T_Yellow.DN) RES(T_Yellow)
\`\`\`

## Production considerations

Real intersections use a conflict monitor, watchdog, and flash-yellow failure mode. The PLC pattern above is only the normal-cycle logic; safety is a separate, hardwired layer.`,
  starter: {
    LADDER: [
      rung(
        "traffic-r1",
        "Initialize to red on the first scan.",
        ins("traffic-n1", "XIC", "S:FS"),
        ins("traffic-n2", "OTL", "Red"),
      ),
      rung(
        "traffic-r2",
        "This timer is too long and nothing advances the phases.",
        ins("traffic-n3", "XIC", "Enable"),
        ins("traffic-n4", "XIC", "Red"),
        ins("traffic-n5", "TON", "T_Red", "5000"),
      ),
      rung(
        "traffic-r3",
        "Green latch with no phase handoff.",
        ins("traffic-n6", "XIC", "T_Red.DN"),
        ins("traffic-n7", "OTL", "Green"),
      ),
    ],
    STRUCTURED_TEXT: `IF S:FS THEN
  Cycle_Time := 0;
END_IF;

Cycle_Time := Cycle_Time + 10;

(* Wrong durations and an overlap: Red and Green can both be on. *)
Red := Cycle_Time < 1000;
Green := Cycle_Time >= 1000 AND Cycle_Time < 3000;
Yellow := Cycle_Time >= 3000;`,
  },
  solution: {
    LADDER: [
      rung(
        "traffic-sol-r1",
        "First scan: red.",
        ins("traffic-sol-n1", "XIC", "S:FS"),
        ins("traffic-sol-n2", "OTL", "Red"),
      ),
      rung(
        "traffic-sol-r2",
        "Red phase timer.",
        ins("traffic-sol-n3", "XIC", "Enable"),
        ins("traffic-sol-n4", "XIC", "Red"),
        ins("traffic-sol-n5", "TON", "T_Red", "3000"),
      ),
      rung(
        "traffic-sol-r3",
        "Red → Green.",
        ins("traffic-sol-n6", "XIC", "T_Red.DN"),
        ins("traffic-sol-n7", "OTU", "Red"),
      ),
      rung(
        "traffic-sol-r4",
        "Green latch.",
        ins("traffic-sol-n8", "XIC", "T_Red.DN"),
        ins("traffic-sol-n9", "OTL", "Green"),
      ),
      rung(
        "traffic-sol-r5",
        "Green phase timer.",
        ins("traffic-sol-n10", "XIC", "Enable"),
        ins("traffic-sol-n11", "XIC", "Green"),
        ins("traffic-sol-n12", "TON", "T_Green", "2000"),
      ),
      rung(
        "traffic-sol-r6",
        "Green → Yellow.",
        ins("traffic-sol-n13", "XIC", "T_Green.DN"),
        ins("traffic-sol-n14", "OTU", "Green"),
      ),
      rung(
        "traffic-sol-r7",
        "Yellow latch.",
        ins("traffic-sol-n15", "XIC", "T_Green.DN"),
        ins("traffic-sol-n16", "OTL", "Yellow"),
      ),
      rung(
        "traffic-sol-r8",
        "Yellow phase timer.",
        ins("traffic-sol-n17", "XIC", "Enable"),
        ins("traffic-sol-n18", "XIC", "Yellow"),
        ins("traffic-sol-n19", "TON", "T_Yellow", "1000"),
      ),
      rung(
        "traffic-sol-r9",
        "Yellow → Red.",
        ins("traffic-sol-n20", "XIC", "T_Yellow.DN"),
        ins("traffic-sol-n21", "OTU", "Yellow"),
      ),
      rung(
        "traffic-sol-r10",
        "Relatch red.",
        ins("traffic-sol-n22", "XIC", "T_Yellow.DN"),
        ins("traffic-sol-n23", "OTL", "Red"),
      ),
      rung(
        "traffic-sol-r11",
        "Reset red timer.",
        ins("traffic-sol-n24", "XIC", "T_Yellow.DN"),
        ins("traffic-sol-n25", "RES", "T_Red"),
      ),
      rung(
        "traffic-sol-r12",
        "Reset green timer.",
        ins("traffic-sol-n26", "XIC", "T_Yellow.DN"),
        ins("traffic-sol-n27", "RES", "T_Green"),
      ),
      rung(
        "traffic-sol-r13",
        "Reset yellow timer.",
        ins("traffic-sol-n28", "XIC", "T_Yellow.DN"),
        ins("traffic-sol-n29", "RES", "T_Yellow"),
      ),
    ],
    STRUCTURED_TEXT: `IF S:FS THEN
  Cycle_Time := 0;
END_IF;

IF Enable THEN
  Cycle_Time := Cycle_Time + 10;
  IF Cycle_Time >= 6000 THEN
    Cycle_Time := 0;
  END_IF;
END_IF;

Red := Cycle_Time < 3000;
Green := Cycle_Time >= 3000 AND Cycle_Time < 5000;
Yellow := Cycle_Time >= 5000;`,
  },
  tests: [
    {
      id: "traffic-red",
      name: "Starts on red",
      durationMs: 1000,
      steps: [
        step(100, undefined, { Red: true, Green: false, Yellow: false }),
      ],
    },
    {
      id: "traffic-green",
      name: "Red to green at 3 s",
      durationMs: 3700,
      steps: [
        step(100, undefined, { Red: true, Green: false }),
        step(3400, undefined, { Red: false, Green: true, Yellow: false }),
      ],
    },
    {
      id: "traffic-yellow",
      name: "Green to yellow at 5 s",
      durationMs: 5600,
      steps: [step(5400, undefined, { Red: false, Green: false, Yellow: true })],
    },
    {
      id: "traffic-loop",
      name: "Yellow back to red at 6 s",
      durationMs: 6800,
      steps: [step(6600, undefined, { Red: true, Green: false, Yellow: false })],
    },
    {
      id: "traffic-repeat",
      name: "Cycle repeats",
      isHidden: true,
      durationMs: 11400,
      steps: [
        step(9400, undefined, { Green: true, Red: false }),
        step(11100, undefined, { Yellow: true, Green: false }),
      ],
    },
    {
      id: "traffic-overlap",
      name: "No lamp overlap",
      isHidden: true,
      durationMs: 7000,
      steps: [
        step(2900, undefined, { Red: true, Green: false, Yellow: false }),
        step(4900, undefined, { Red: false, Green: true, Yellow: false }),
        step(5900, undefined, { Red: false, Green: false, Yellow: true }),
      ],
    },
  ],
  plant: "TRAFFIC",
  controller: "Allen-Bradley ControlLogix 5580",
  acceptance: 31.6,
  solves: 3880,
  scanBenchmarkUs: 19.2,
  points: 45,
};

const tankTags = [
  tagDef("Tank_Level", "REAL", "INPUT", {
    initialValue: 50,
    min: 0,
    max: 100,
    unit: "%",
    description: "Radar level transmitter, 0–100 %.",
  }),
  tagDef("Fill_Valve", "BOOL", "OUTPUT", { description: "Inlet fill valve." }),
  tagDef("Drain_Pump", "BOOL", "OUTPUT", { description: "Overflow protection pump." }),
];

const tank: Problem = {
  slug: "tank-level-hysteresis",
  title: "Tank Level Hysteresis",
  difficulty: "Medium",
  categories: ["Analog & Math Scaling", "Fault Handling & Safety Interlocks"],
  industries: ["Water & Wastewater", "Food & Beverage", "Chemical"],
  summary:
    "Control a fill valve with a 30/70 deadband, keep it latched through the middle, and protect the tank from overflow.",
  description: `## The brief

A buffer tank must stay between **30 %** and **70 %**.

- Below 30 %: open \`Fill_Valve\`.
- Above 70 %: close \`Fill_Valve\`.
- Between 30 % and 70 %: **hold the previous valve state** (hysteresis / deadband).
- Above 85 %: run \`Drain_Pump\` for overflow protection.

A naive "if below 30 open, if above 70 close" written as two independent OTE rungs will chatter every scan as the level crosses a threshold. Use latches (or a single state variable) so the valve only changes at the edges.

## Success criteria

- Fill opens when the level falls below 30 %.
- Fill stays open at 40 %, 50 %, and 65 % if it was already open.
- Fill closes once the level exceeds 70 %.
- Fill does not re-open until the level falls below 30 % again.
- Drain pump runs above 85 %, stops below 80 %.

## Why hysteresis matters

Valves and pumps have finite life. A controller that hunts around a single setpoint will destroy a solenoid in weeks. A deadband is not a tuning detail; it is reliability engineering.`,
  tags: tankTags,
  hints: [
    "OTL on the low-level condition and OTU on the high-level condition gives you a latch with a deadband.",
    "Do not use OTE for both thresholds — the second rung overwrites the first every scan.",
    "Drain protection is independent of the fill loop.",
  ],
  editorial: `## Latch the state, not the sensor

\`\`\`text
LES(Tank_Level,30) OTL(Fill_Valve)
GRT(Tank_Level,70) OTU(Fill_Valve)
GRT(Tank_Level,85) OTE(Drain_Pump)
\`\`\`

Between 30 and 70, neither latch instruction fires, so the valve holds its last state. That is exactly what a deadband is.

## The math

The hysteresis band is \`70 - 30 = 40 %\`. The midpoint is 50 %, but the controller never targets the midpoint — it switches at the edges. The band must be wider than the sensor noise and the process dead time.

## Structured Text

\`\`\`text
IF Tank_Level < 30 THEN
  Fill_Valve := TRUE;
ELSIF Tank_Level > 70 THEN
  Fill_Valve := FALSE;
END_IF;

Drain_Pump := Tank_Level > 85;
\`\`\`

The IF/ELSIF is a clean set-reset latch. With no ELSE, the valve holds. This is a great example of why "no assignment" is a feature.

## Overflow layer

\`Drain_Pump\` is deliberately independent. If the fill valve sticks open, the pump is the last line of defense. In a real design you would also add a high-high switch hardwired to the safety system.`,
  starter: {
    LADDER: [
      rung(
        "tank-r1",
        "This fills only above 70 % — the comparison is backwards.",
        ins("tank-n1", "GRT", "Tank_Level", "70"),
        ins("tank-n2", "OTE", "Fill_Valve"),
      ),
      rung(
        "tank-r2",
        "Overflow pump is present, but the fill loop has no hysteresis.",
        ins("tank-n3", "GRT", "Tank_Level", "90"),
        ins("tank-n4", "OTE", "Drain_Pump"),
      ),
    ],
    STRUCTURED_TEXT: `(* Backwards and no deadband. *)
Fill_Valve := Tank_Level > 70;
Drain_Pump := Tank_Level > 90;`,
  },
  solution: {
    LADDER: [
      rung(
        "tank-sol-r1",
        "Low-level set.",
        ins("tank-sol-n1", "LES", "Tank_Level", "30"),
        ins("tank-sol-n2", "OTL", "Fill_Valve"),
      ),
      rung(
        "tank-sol-r2",
        "High-level reset. Between 30 and 70 the valve holds.",
        ins("tank-sol-n3", "GRT", "Tank_Level", "70"),
        ins("tank-sol-n4", "OTU", "Fill_Valve"),
      ),
      rung(
        "tank-sol-r3",
        "Independent overflow protection.",
        ins("tank-sol-n5", "GRT", "Tank_Level", "85"),
        ins("tank-sol-n6", "OTE", "Drain_Pump"),
      ),
    ],
    STRUCTURED_TEXT: `IF Tank_Level < 30 THEN
  Fill_Valve := TRUE;
ELSIF Tank_Level > 70 THEN
  Fill_Valve := FALSE;
END_IF;

Drain_Pump := Tank_Level > 85;`,
  },
  tests: [
    {
      id: "tank-low",
      name: "Opens below 30 %",
      durationMs: 600,
      steps: [
        step(0, { Tank_Level: 20 }),
        step(100, undefined, { Fill_Valve: true }),
      ],
    },
    {
      id: "tank-deadband",
      name: "Holds through the deadband",
      durationMs: 1400,
      steps: [
        step(0, { Tank_Level: 20 }),
        step(300, { Tank_Level: 50 }),
        step(500, undefined, { Fill_Valve: true }),
        step(800, { Tank_Level: 65 }),
        step(1000, undefined, { Fill_Valve: true }, "Between 30 and 70 the valve must hold."),
      ],
    },
    {
      id: "tank-high",
      name: "Closes above 70 %",
      durationMs: 1400,
      steps: [
        step(0, { Tank_Level: 20 }),
        step(500, { Tank_Level: 75 }),
        step(700, undefined, { Fill_Valve: false }),
        step(1100, { Tank_Level: 50 }),
        step(1200, undefined, { Fill_Valve: false }, "It must not re-open until the level falls below 30 %."),
      ],
    },
    {
      id: "tank-overflow",
      name: "Overflow pump",
      isHidden: true,
      durationMs: 1200,
      steps: [
        step(0, { Tank_Level: 95 }),
        step(100, undefined, { Drain_Pump: true }),
        step(600, { Tank_Level: 50 }),
        step(700, undefined, { Drain_Pump: false }),
      ],
    },
    {
      id: "tank-restart",
      name: "Re-opens after a low level",
      isHidden: true,
      durationMs: 2000,
      steps: [
        step(0, { Tank_Level: 20 }),
        step(400, { Tank_Level: 75 }),
        step(600, undefined, { Fill_Valve: false }),
        step(1000, { Tank_Level: 25 }),
        step(1200, undefined, { Fill_Valve: true }),
      ],
    },
  ],
  plant: "TANK",
  controller: "AutomationDirect Productivity3000",
  acceptance: 44.1,
  solves: 6120,
  scanBenchmarkUs: 13.4,
  points: 25,
};

const scaleTags = [
  tagDef("Enable", "BOOL", "INPUT", {
    initialValue: true,
    description: "Scaling block permissive.",
  }),
  tagDef("Raw_Input", "DINT", "INPUT", {
    initialValue: 16384,
    min: 0,
    max: 32767,
    description: "Raw analog input counts.",
  }),
  tagDef("Scaled_Percent", "REAL", "OUTPUT", {
    unit: "%",
    description: "Engineering units, 0–100 %.",
  }),
];

const scaling: Problem = {
  slug: "4-20ma-scaling",
  title: "4–20 mA Scaling",
  difficulty: "Easy",
  categories: ["Analog & Math Scaling"],
  industries: ["Water & Wastewater", "Chemical", "Oil & Gas"],
  summary:
    "Turn raw 0–32767 analog counts into a clamped 0–100 % engineering value with the SCP instruction.",
  description: `## The brief

A level transmitter feeds a 4–20 mA signal into a 16-bit analog card. \`Raw_Input\` ranges from **0** to **32767** counts. Scale it to **0.0–100.0 %** in \`Scaled_Percent\`.

The value must be **clamped** to the output range. A failed transmitter can drive the raw value above 32767 or below 0; the scaled result must never leave 0–100.

## Success criteria

- Raw 0 → 0.0 %
- Raw 16384 → ~50.0 %
- Raw 32767 → 100.0 %
- Raw 8192 → ~25.0 %
- Out-of-range raw values clamp to 0 or 100.
- The value updates every scan while the math rung is enabled.

The starter has a Siemens-style maximum on a Logix card. Check the tag table, not the comment.`,
  tags: scaleTags,
  hints: [
    "SCP(Raw_Input, 0, 32767, 0, 100, Scaled_Percent) does the whole job.",
    "If you use raw math, divide by 32767.0 (not 32767) to force REAL arithmetic.",
    "Clamp with the LIMIT function in ST or SCP in Ladder.",
  ],
  editorial: `## The one-liner

\`\`\`text
XIC(Enable) SCP(Raw_Input,0,32767,0,100,Scaled_Percent)
\`\`\`

\`Enable\` is a permanent permissive that powers the math block every scan. A real program might gate this on a channel-healthy bit.

## Structured Text

\`\`\`text
Scaled_Percent := LIMIT(0.0, (Raw_Input / 32767.0) * 100.0, 100.0);
\`\`\`

## Why the max matters

A 4–20 mA signal on a 16-bit Logix card is often scaled 0–32767, while Siemens and many others use 0–27648. Copy-pasting a scaling block between platforms is a classic commissioning bug: the number looks plausible, but every reading is off by ~18 %.

## Integer vs REAL division

In many PLC dialects, \`Raw_Input / 32767\` with two integers performs integer division and returns 0 or 1. Force a REAL operand: \`32767.0\`. Rockwell Logix is more forgiving, but the habit will save you on other platforms.`,
  starter: {
    LADDER: [
      rung(
        "scale-r1",
        "The input maximum is wrong for this card. Find the right range.",
        ins("scale-n1", "XIC", "Enable"),
        ins("scale-n2", "SCP", "Raw_Input", "0", "27648", "0", "100", "Scaled_Percent"),
      ),
    ],
    STRUCTURED_TEXT: `(* Siemens-style maximum on a Logix card. *)
Scaled_Percent := (Raw_Input / 27648.0) * 100.0;`,
  },
  solution: {
    LADDER: [
      rung(
        "scale-sol-r1",
        "Scale with parameters. The permissive powers the block every scan.",
        ins("scale-sol-n1", "XIC", "Enable"),
        ins(
          "scale-sol-n2",
          "SCP",
          "Raw_Input",
          "0",
          "32767",
          "0",
          "100",
          "Scaled_Percent",
        ),
      ),
    ],
    STRUCTURED_TEXT: `Scaled_Percent := LIMIT(0.0, (Raw_Input / 32767.0) * 100.0, 100.0);`,
  },
  tests: [
    {
      id: "scale-mid",
      name: "Mid-scale",
      durationMs: 400,
      steps: [
        step(0, { Raw_Input: 16384 }),
        step(100, undefined, { Scaled_Percent: 50 }, undefined, 0.1),
      ],
    },
    {
      id: "scale-zero",
      name: "Zero counts",
      durationMs: 400,
      steps: [
        step(0, { Raw_Input: 0 }),
        step(100, undefined, { Scaled_Percent: 0 }, undefined, 0.01),
      ],
    },
    {
      id: "scale-full",
      name: "Full scale",
      durationMs: 400,
      steps: [
        step(0, { Raw_Input: 32767 }),
        step(100, undefined, { Scaled_Percent: 100 }, undefined, 0.01),
      ],
    },
    {
      id: "scale-quarter",
      name: "Quarter scale",
      isHidden: true,
      durationMs: 400,
      steps: [
        step(0, { Raw_Input: 8192 }),
        step(100, undefined, { Scaled_Percent: 25 }, undefined, 0.1),
      ],
    },
    {
      id: "scale-clamp",
      name: "Clamps out-of-range inputs",
      isHidden: true,
      durationMs: 800,
      steps: [
        step(0, { Raw_Input: 40000 }),
        step(100, undefined, { Scaled_Percent: 100 }, undefined, 0.01),
        step(300, { Raw_Input: -1000 }),
        step(400, undefined, { Scaled_Percent: 0 }, undefined, 0.01),
      ],
    },
  ],
  plant: "TANK",
  controller: "Allen-Bradley CompactLogix 5380",
  acceptance: 67.9,
  solves: 21940,
  scanBenchmarkUs: 9.8,
  points: 15,
};

const mixerTags = [
  tagDef("Start_Batch", "BOOL", "INPUT", { initialValue: false }),
  tagDef("Level_Sensor", "REAL", "INPUT", { initialValue: 0, unit: "%" }),
  tagDef("Temp_Sensor", "REAL", "INPUT", { initialValue: 20, unit: "°C" }),
  tagDef("Fill_Valve", "BOOL", "OUTPUT"),
  tagDef("Heater", "BOOL", "OUTPUT"),
  tagDef("Mixer", "BOOL", "OUTPUT"),
  tagDef("Drain_Valve", "BOOL", "OUTPUT"),
  tagDef("State", "DINT", "LOCAL", { initialValue: 0 }),
  tagDef("Mix_Timer", "TIMER", "LOCAL"),
];

const mixer: Problem = {
  slug: "batch-mixer-state-machine",
  title: "Batch Mixer State Machine",
  difficulty: "Hard",
  categories: ["State Machines & Sequencing", "Analog & Math Scaling"],
  industries: ["Food & Beverage", "Chemical", "Pharmaceutical"],
  summary:
    "Implement a four-state batch sequence: fill, heat + mix, timed mix, drain — with clean handoffs and no valve conflicts.",
  description: `## The brief

A batch mixer runs this sequence:

1. **Fill** — open \`Fill_Valve\` until \`Level_Sensor >= 80\`.
2. **Heat + Mix** — close fill, turn on \`Heater\` and \`Mixer\` until \`Temp_Sensor >= 60\`.
3. **Timed Mix** — heater off, mixer on for **2000 ms**, then drain.
4. **Drain** — \`Drain_Valve\` open until \`Level_Sensor <= 5\`, then return to idle.

Idle state is 0. \`Start_Batch\` begins a cycle. All other outputs must be OFF in idle. Use \`State\` and \`Mix_Timer\` from the tag table.

## Success criteria

- Idle with Start FALSE: every output is OFF.
- Start TRUE at low level: fill valve opens.
- Level reaches 80 %: fill closes, heater and mixer turn on.
- Temperature reaches 60 °C: heater off, mixer stays on, and a 2 s mix timer starts.
- After 2 s: mixer off, drain valve opens.
- Level drops to 5 %: drain closes, state returns to 0.
- At no point are fill and drain open at the same time.

## This is the real test

State machines are where "it works on my desk" logic goes to die. The hard part is not any single state — it is the handoff, the timer reset, and proving that impossible combinations cannot happen.`,
  tags: mixerTags,
  hints: [
    "A CASE statement maps the four states directly. Set every output explicitly in every state so nothing leaks between phases.",
    "Reset Mix_Timer when leaving state 2, not when entering state 3, or the done bit can flicker.",
    "Require Start_Batch in the 0 → 1 transition; otherwise a high level can skip the operator.",
  ],
  editorial: `## CASE is the right tool

\`\`\`text
CASE State OF
  0:
    Fill_Valve := Start_Batch AND Level_Sensor < 80;
    Heater := FALSE; Mixer := FALSE; Drain_Valve := FALSE;
    IF Start_Batch AND Level_Sensor >= 80 THEN
      Fill_Valve := FALSE;
      State := 1;
    END_IF;
  1:
    Fill_Valve := FALSE; Heater := TRUE; Mixer := TRUE; Drain_Valve := FALSE;
    IF Temp_Sensor >= 60 THEN
      Heater := FALSE;
      State := 2;
    END_IF;
  2:
    Heater := FALSE; Mixer := TRUE; Drain_Valve := FALSE;
    TON(Mix_Timer, 2000, TRUE);
    IF Mix_Timer.DN THEN
      RES(Mix_Timer);
      Mixer := FALSE;
      Drain_Valve := TRUE;
      State := 3;
    END_IF;
  3:
    Fill_Valve := FALSE; Heater := FALSE; Mixer := FALSE; Drain_Valve := TRUE;
    IF Level_Sensor <= 5 THEN
      Drain_Valve := FALSE;
      State := 0;
    END_IF;
ELSE
  State := 0;
END_CASE;
\`\`\`

## Why set every output?

The classic state-machine bug: state 1 turns on the heater, state 2 forgets to turn it off, and the batch boils over three months later. Explicitly assigning every output in every state makes the behavior total and reviewable.

## Timer reset

\`RES(Mix_Timer)\` executes in the same scan as the state transition. Without it, the timer stays at \`.DN = TRUE\` and the next batch skips the mix step entirely.

## Ladder translation

In Ladder, each state is an OTL/OTU group or a numeric EQU contact per state. It is more verbose, but the same discipline applies: one rung per state, explicit output assignments, and a single transition rung per edge.`,
  starter: {
    LADDER: [
      rung(
        "mixer-r1",
        "Fill while Start is held. No state machine yet.",
        ins("mixer-n1", "XIC", "Start_Batch"),
        ins("mixer-n2", "LES", "Level_Sensor", "80"),
        ins("mixer-n3", "OTE", "Fill_Valve"),
      ),
      rung(
        "mixer-r2",
        "Mixer runs whenever the level is high. Heater is never controlled.",
        ins("mixer-n4", "GRT", "Level_Sensor", "10"),
        ins("mixer-n5", "OTE", "Mixer"),
      ),
    ],
    STRUCTURED_TEXT: `(* Placeholder: fill and mix are tied to the level, not to a sequence. *)
IF Start_Batch AND Level_Sensor < 80 THEN
  Fill_Valve := TRUE;
ELSE
  Fill_Valve := FALSE;
END_IF;

Mixer := Level_Sensor >= 10;
Heater := FALSE;
Drain_Valve := FALSE;`,
  },
  solution: {
    STRUCTURED_TEXT: `CASE State OF
  0:
    Fill_Valve := Start_Batch AND Level_Sensor < 80;
    Heater := FALSE;
    Mixer := FALSE;
    Drain_Valve := FALSE;
    IF Start_Batch AND Level_Sensor >= 80 THEN
      Fill_Valve := FALSE;
      State := 1;
    END_IF;

  1:
    Fill_Valve := FALSE;
    Heater := TRUE;
    Mixer := TRUE;
    Drain_Valve := FALSE;
    IF Temp_Sensor >= 60 THEN
      Heater := FALSE;
      State := 2;
    END_IF;

  2:
    Heater := FALSE;
    Mixer := TRUE;
    Drain_Valve := FALSE;
    TON(Mix_Timer, 2000, TRUE);
    IF Mix_Timer.DN THEN
      RES(Mix_Timer);
      Mixer := FALSE;
      State := 3;
    END_IF;

  3:
    Fill_Valve := FALSE;
    Heater := FALSE;
    Mixer := FALSE;
    Drain_Valve := TRUE;
    IF Level_Sensor <= 5 THEN
      Drain_Valve := FALSE;
      State := 0;
    END_IF;

ELSE
  State := 0;
END_CASE;`,
  },
  tests: [
    {
      id: "mixer-start",
      name: "Starts filling",
      durationMs: 800,
      steps: [
        step(0, { Start_Batch: true, Level_Sensor: 10 }),
        step(200, undefined, {
          Fill_Valve: true,
          Heater: false,
          Mixer: false,
          Drain_Valve: false,
        }),
      ],
    },
    {
      id: "mixer-heat",
      name: "Heat and mix at level",
      durationMs: 1600,
      steps: [
        step(0, { Start_Batch: true, Level_Sensor: 10 }),
        step(500, { Level_Sensor: 85 }),
        step(700, undefined, { Fill_Valve: false, Heater: true, Mixer: true }),
      ],
    },
    {
      id: "mixer-temp",
      name: "Temperature advances the state",
      durationMs: 3800,
      steps: [
        step(0, { Start_Batch: true, Level_Sensor: 85 }),
        step(300, { Temp_Sensor: 70 }),
        step(500, undefined, { Heater: false, Mixer: true, Drain_Valve: false }),
        step(3000, undefined, { Mixer: false, Drain_Valve: true }, "After the 2 s mix, drain should open."),
      ],
    },
    {
      id: "mixer-drain",
      name: "Drain returns to idle",
      isHidden: true,
      durationMs: 4600,
      steps: [
        step(0, { Start_Batch: true, Level_Sensor: 85 }),
        step(300, { Temp_Sensor: 70 }),
        step(3000, { Level_Sensor: 0, Start_Batch: false }),
        step(3400, undefined, { Drain_Valve: false, Mixer: false, Fill_Valve: false, Heater: false }),
      ],
    },
    {
      id: "mixer-idle",
      name: "Start is required",
      isHidden: true,
      durationMs: 900,
      steps: [
        step(0, { Start_Batch: false, Level_Sensor: 85 }),
        step(200, undefined, { Fill_Valve: false, Heater: false, Mixer: false, Drain_Valve: false }),
      ],
    },
  ],
  plant: "MIXER",
  controller: "Siemens S7-1500",
  acceptance: 22.7,
  solves: 1840,
  scanBenchmarkUs: 24.9,
  points: 60,
};

const estopTags = [
  tagDef("Sensor_A", "BOOL", "INPUT", { description: "Channel A light curtain output." }),
  tagDef("Sensor_B", "BOOL", "INPUT", { description: "Channel B light curtain output." }),
  tagDef("Reset_PB", "BOOL", "INPUT"),
  tagDef("Run_Cmd", "BOOL", "INPUT", { initialValue: true }),
  tagDef("Motor_Output", "BOOL", "OUTPUT"),
  tagDef("Safety_Fault", "BOOL", "OUTPUT"),
  tagDef("Fault_Timer", "TIMER", "LOCAL"),
];

const estop: Problem = {
  slug: "sensor-disagreement-trip",
  title: "Sensor Disagreement Trip",
  difficulty: "Expert",
  categories: ["Fault Handling & Safety Interlocks", "Timers & Counters"],
  industries: ["Automotive", "Robotics", "Material Handling"],
  summary:
    "Two redundant safety channels disagree for 500 ms: latch a fault, stop the motor, and require agreement plus a deliberate reset.",
  description: `## The brief

Two redundant channels watch the same dangerous zone. They should always agree. If \`Sensor_A\` and \`Sensor_B\` disagree for **500 ms**, the machine must:

1. Latch \`Safety_Fault\`.
2. Drop \`Motor_Output\`.
3. Stay faulted until the channels **agree** and \`Reset_PB\` is pressed.
4. Ignore reset while the channels still disagree.

When the sensors agree (both TRUE or both FALSE), the motor may run if \`Run_Cmd\` is true and there is no latched fault.

## Success criteria

- Both channels agree → motor runs, no fault.
- 500 ms of disagreement → fault latches, motor stops.
- Channels re-agree → fault remains latched.
- Reset while agreeing → fault clears, motor may restart.
- Reset while disagreeing → fault stays latched.

## Why two channels?

A single sensor can fail in either direction. Redundancy only helps if **disagreement** is itself a fault. This is the core idea behind safety-rated light curtains, e-stop circuits, and watchdog pairs.

## Critical detail

A 100 ms glitch should not trip the machine, but a stuck channel must. The 500 ms filter is a trade-off between nuisance trips and detection time — and in a real safety system, the safety PLC does this hardwired, not in a general-purpose program.`,
  tags: estopTags,
  hints: [
    "NEQ on the two sensors feeds a TON with a 500 ms preset.",
    "The reset permissive is (Sensor_A = Sensor_B), not simply Sensor_A.",
    "Latch the fault with OTL and clear it only when reset AND agreement are both true.",
    "Use two separate rungs for both-agree TRUE and both-agree FALSE if you avoid the EQU instruction.",
  ],
  editorial: `## Agreement, not truth

Both sensors FALSE is just as valid as both TRUE. The condition you need is equality:

\`\`\`text
TON(Fault_Timer, 500, Sensor_A <> Sensor_B);
IF Fault_Timer.DN THEN
  Safety_Fault := TRUE;
END_IF;

IF Reset_PB AND Sensor_A = Sensor_B THEN
  Safety_Fault := FALSE;
  RES(Fault_Timer);
END_IF;

Motor_Output := Run_Cmd AND Sensor_A = Sensor_B AND NOT Safety_Fault;
\`\`\`

## Ladder translation

\`\`\`text
NEQ(Sensor_A,Sensor_B) TON(Fault_Timer,500)
XIC(Fault_Timer.DN) OTL(Safety_Fault)
XIC(Reset_PB) EQU(Sensor_A,Sensor_B) OTU(Safety_Fault)
XIC(Reset_PB) EQU(Sensor_A,Sensor_B) RES(Fault_Timer)
XIC(Run_Cmd) EQU(Sensor_A,Sensor_B) XIO(Safety_Fault) OTE(Motor_Output)
\`\`\`

## What this pattern teaches

- A timer can debounce **faults**, not only sensors.
- A latched fault must have a reset that is at least as strict as its set condition.
- "Both false" is not "no signal." Treat equality as the healthy state.

## Real safety systems

This is a teaching model. An actual safety function needs a certified safety PLC or relay, dual-channel monitoring with cross-fault detection, and a risk assessment per ISO 13849 / IEC 62061. Rungly is for learning the logic — not for certifying a guard.`,
  starter: {
    LADDER: [
      rung(
        "estop-r1",
        "The raw difference drives the fault directly: a 10 ms glitch trips the machine.",
        ins("estop-n1", "NEQ", "Sensor_A", "Sensor_B"),
        ins("estop-n2", "OTE", "Safety_Fault"),
      ),
      rung(
        "estop-r2",
        "Motor only looks at channel A. Channel B could be stuck low.",
        ins("estop-n3", "XIC", "Run_Cmd"),
        ins("estop-n4", "XIC", "Sensor_A"),
        ins("estop-n5", "XIO", "Safety_Fault"),
        ins("estop-n6", "OTE", "Motor_Output"),
      ),
    ],
    STRUCTURED_TEXT: `(* No filter, no latch, and only channel A is trusted. *)
Safety_Fault := Sensor_A <> Sensor_B;
Motor_Output := Run_Cmd AND Sensor_A AND NOT Safety_Fault;`,
  },
  solution: {
    LADDER: [
      rung(
        "estop-sol-r1",
        "500 ms disagreement filter.",
        ins("estop-sol-n1", "NEQ", "Sensor_A", "Sensor_B"),
        ins("estop-sol-n2", "TON", "Fault_Timer", "500"),
      ),
      rung(
        "estop-sol-r2",
        "Latch the safety fault.",
        ins("estop-sol-n3", "XIC", "Fault_Timer.DN"),
        ins("estop-sol-n4", "OTL", "Safety_Fault"),
      ),
      rung(
        "estop-sol-r3",
        "Reset only when the channels agree.",
        ins("estop-sol-n5", "XIC", "Reset_PB"),
        ins("estop-sol-n6", "EQU", "Sensor_A", "Sensor_B"),
        ins("estop-sol-n7", "OTU", "Safety_Fault"),
      ),
      rung(
        "estop-sol-r4",
        "Clear the fault timer on a valid reset.",
        ins("estop-sol-n8", "XIC", "Reset_PB"),
        ins("estop-sol-n9", "EQU", "Sensor_A", "Sensor_B"),
        ins("estop-sol-n10", "RES", "Fault_Timer"),
      ),
      rung(
        "estop-sol-r5",
        "Run only with agreement and no latched fault.",
        ins("estop-sol-n11", "XIC", "Run_Cmd"),
        ins("estop-sol-n12", "EQU", "Sensor_A", "Sensor_B"),
        ins("estop-sol-n13", "XIO", "Safety_Fault"),
        ins("estop-sol-n14", "OTE", "Motor_Output"),
      ),
    ],
    STRUCTURED_TEXT: `TON(Fault_Timer, 500, Sensor_A <> Sensor_B);

IF Fault_Timer.DN THEN
  Safety_Fault := TRUE;
END_IF;

IF Reset_PB AND Sensor_A = Sensor_B THEN
  Safety_Fault := FALSE;
  RES(Fault_Timer);
END_IF;

Motor_Output := Run_Cmd AND Sensor_A = Sensor_B AND NOT Safety_Fault;`,
  },
  tests: [
    {
      id: "estop-healthy",
      name: "Agreement runs the motor",
      durationMs: 900,
      steps: [
        step(0, { Sensor_A: true, Sensor_B: true, Run_Cmd: true }),
        step(100, undefined, { Motor_Output: true, Safety_Fault: false }),
      ],
    },
    {
      id: "estop-trip",
      name: "500 ms disagreement trips",
      durationMs: 2000,
      steps: [
        step(0, { Sensor_A: true, Sensor_B: true }),
        step(100, { Sensor_B: false }),
        step(400, undefined, { Safety_Fault: false }, "A short disagreement must not trip yet."),
        step(800, undefined, { Safety_Fault: true, Motor_Output: false }),
      ],
    },
    {
      id: "estop-latched",
      name: "Fault stays latched after agreement",
      durationMs: 2400,
      steps: [
        step(0, { Sensor_A: true, Sensor_B: true }),
        step(100, { Sensor_B: false }),
        step(800, undefined, { Safety_Fault: true }),
        step(1100, { Sensor_B: true }),
        step(1400, undefined, { Safety_Fault: true, Motor_Output: false }),
      ],
    },
    {
      id: "estop-reset",
      name: "Reset clears after agreement",
      durationMs: 3000,
      steps: [
        step(0, { Sensor_A: true, Sensor_B: true }),
        step(100, { Sensor_B: false }),
        step(800, undefined, { Safety_Fault: true }),
        step(1100, { Sensor_B: true }),
        step(1200, { Reset_PB: true }),
        step(1300, { Reset_PB: false }),
        step(1500, undefined, { Safety_Fault: false, Motor_Output: true }),
      ],
    },
    {
      id: "estop-reset-blocked",
      name: "Reset blocked while disagreeing",
      isHidden: true,
      durationMs: 3200,
      steps: [
        step(0, { Sensor_A: true, Sensor_B: true }),
        step(100, { Sensor_B: false }),
        step(800, undefined, { Safety_Fault: true }),
        step(1000, { Reset_PB: true }),
        step(1300, undefined, { Safety_Fault: true }, "Reset must not clear a live disagreement."),
        step(1400, { Reset_PB: false }),
        step(1600, { Sensor_B: true }),
        step(1700, { Reset_PB: true }),
        step(1800, { Reset_PB: false }),
        step(2000, undefined, { Safety_Fault: false, Motor_Output: true }),
      ],
    },
    {
      id: "estop-both-low",
      name: "Both channels low is healthy",
      isHidden: true,
      durationMs: 900,
      steps: [
        step(0, { Sensor_A: false, Sensor_B: false, Run_Cmd: true }),
        step(100, undefined, { Motor_Output: true, Safety_Fault: false }),
      ],
    },
  ],
  plant: "NONE",
  controller: "Allen-Bradley GuardLogix 5580",
  acceptance: 18.9,
  solves: 940,
  scanBenchmarkUs: 15.7,
  points: 80,
};

const directSealIn: Problem = {
  ...sealIn,
  slug: "productivity2000-seal-in",
  title: "Productivity2000 Seal-In",
  categories: ["AutomationDirect", "Bitwise & Relay Logic"],
  industries: ["Packaging", "Material Handling", "Water / Wastewater"],
  summary:
    "Commission the canonical seal-in starter on an AutomationDirect Productivity2000 rack with DirectLOGIC-style X/Y addressing.",
  controller: "AutomationDirect Productivity2000",
  description: `## The brief

A packaging conveyor needs a seal-in starter on a **Productivity2000** CPU. The field wiring is already landed:

- \`Start_PB\` → **X0** (normally open pushbutton)
- \`Stop_PB\` → **X1** (normally closed pushbutton, TRUE = pressed)
- \`Motor_Run\` → **Y0** (motor starter coil)

Build the same self-holding circuit you would write in Productivity Suite. The tag names stay readable in the editor; the hardware view shows the physical X/Y addresses.

## Success criteria

- \`Motor_Run\` energizes while \`Start_PB\` is held.
- \`Motor_Run\` stays TRUE after \`Start_PB\` is released.
- \`Motor_Run\` drops immediately when \`Stop_PB\` goes TRUE.
- A stop button held before start prevents the motor from starting.

## AutomationDirect notes

Productivity and DirectLOGIC ladder both use the familiar XIC/XIO/OTE contacts. The important field difference is the address map: inputs and outputs are physical points, not Logix-style aliases. Always verify the terminal strip before you trust the drawing.`,
  acceptance: 71.3,
  solves: 1260,
  points: 10,
  daily: false,
};

export const problems: Problem[] = [sealIn, jam, debounce, traffic, tank, scaling, mixer, estop, directSealIn];

export function getProblemBySlug(slug: string): Problem | undefined {
  return problems.find((problem) => problem.slug === slug);
}

export const problemSlugs = problems.map((problem) => problem.slug);

export function getProblemNeighbors(slug: string): {
  previous?: Problem;
  next?: Problem;
} {
  const index = problems.findIndex((problem) => problem.slug === slug);
  if (index < 0) return {};
  return {
    previous: index > 0 ? problems[index - 1] : undefined,
    next: index < problems.length - 1 ? problems[index + 1] : undefined,
  };
}

export const difficultyOrder: Difficulty[] = ["Easy", "Medium", "Hard", "Expert"];

export const problemCategories = Array.from(
  new Set(problems.flatMap((problem) => problem.categories)),
).sort();
