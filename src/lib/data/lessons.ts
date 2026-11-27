export interface LessonSection {
  id: string;
  title: string;
  body: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Lesson {
  slug: string;
  title: string;
  subtitle: string;
  track: string;
  level: "Foundation" | "Intermediate" | "Advanced";
  minutes: number;
  summary: string;
  tags: string[];
  sections: LessonSection[];
  quiz: QuizQuestion[];
  relatedProblems: string[];
  next?: string;
}

export interface Track {
  slug: string;
  title: string;
  description: string;
  level: string;
  minutes: number;
  accent: "emerald" | "cyan" | "violet" | "amber";
  lessons: string[];
  badge: string;
}

export const lessons: Lesson[] = [
  {
    slug: "relay-logic-foundations",
    title: "Seal-In, Interlocks & One-Shots",
    subtitle: "The three patterns that show up in almost every PLC program.",
    track: "Relay Logic Foundations",
    level: "Foundation",
    minutes: 14,
    summary:
      "Learn to read a rung as a circuit, build a self-holding seal-in, layer permissives, and detect edges without creating scan-order bugs.",
    tags: ["Bit logic", "Latching", "Interlocks"],
    sections: [
      {
        id: "rung-as-circuit",
        title: "A rung is a circuit",
        body: `Ladder logic is a drawing of a circuit, not a list of instructions. Power flows from the left rail to the right rail through **contacts** and into **coils**. A contact is a condition; a coil is a decision.

The mental model that scales to every PLC:

- \`XIC\` (**e**xamine **i**f **c**losed) is a normally-open contact. It conducts when the tag is TRUE.
- \`XIO\` (**e**xamine **i**f **o**pen) is a normally-closed contact. It conducts when the tag is FALSE.
- \`OTE\` (**o**utput **e**nergize) writes the rung state to a tag every scan.

\`\`\`text
      Start_PB        Stop_PB
------] [--------------]/[------------( ) Motor_Run
\`\`\`

Read it out loud as a sentence: *"If Start is pressed and Stop is not pressed, energize Motor_Run."* If you cannot read a rung as a sentence, you do not understand it yet.

## Scan order matters

The PLC evaluates rungs top to bottom, once per scan. A coil written on rung 3 cannot affect a contact on rung 2 until the **next** scan. That one-scan delay is the source of a huge share of "impossible" PLC bugs.`,
      },
      {
        id: "seal-in",
        title: "The seal-in (self-holding) circuit",
        body: `A momentary pushbutton is only true while your finger is on it. A motor needs to keep running after you let go. The solution is **feedback**: put a contact of the output in parallel with the start contact.

\`\`\`text
        Start_PB        Stop_PB
----+----] [------+------]/[------------( ) Motor_Run
    |             |
    +--] Motor_Run+
\`\`\`

When Start is pressed, the left branch conducts and the coil energizes. On the next scan, \`Motor_Run\` is TRUE, so the right branch also conducts. The rung now holds itself on.

## The stop contact is outside the branch

This is the part people get wrong. The stop contact must break **both** the start path and the holding path:

\`\`\`text
[XIC(Start_PB)|XIC(Motor_Run)] XIO(Stop_PB) OTE(Motor_Run)
\`\`\`

If you put Stop inside one branch, pressing it may not break the other path. In real machinery, that is a dangerous wiring error.

## Fail-safe wiring

A field stop button is wired **normally closed**. Healthy = TRUE; pressed or broken wire = FALSE. That is why good PLC logic uses \`XIO(Stop_PB)\`: a broken wire looks like a stop, not a permission to run.`,
      },
      {
        id: "interlocks",
        title: "Interlocks and permissives",
        body: `An interlock prevents an action. A permissive allows one. Both are just contacts in series, but naming them clearly makes the program reviewable.

\`\`\`text
XIC(Run_Cmd) XIC(E_Stop_OK) XIO(Jam_Latched) XIC(Guard_Closed) OTE(Conveyor_Motor)
\`\`\`

Each contact answers a different question:

- \`Run_Cmd\` — does the operator want the line to run?
- \`E_Stop_OK\` — is the safety circuit healthy?
- \`Jam_Latched\` — is there an unresolved fault?
- \`Guard_Closed\` — is the physical guard in place?

## Do not hide safety in general-purpose logic

A guard switch on a standard input card is not a safety function. Certified safety requires a safety-rated controller and a risk assessment. In this simulator we model the **logic pattern**, not the certification.

## Naming that survives review

Use names that read as assertions: \`Jam_Latched\`, \`Guard_Closed\`, \`E_Stop_OK\`. Avoid names like \`Fault2\` or \`Bit_17\`. Six months from now, a good tag name is the difference between a five-minute fix and a five-hour call-out.`,
      },
      {
        id: "one-shots",
        title: "Edge detection and one-shots",
        body: `A level signal says "the button is held." An edge signal says "the button was just pressed." Counters, batch starts, and alarm acknowledgements usually want the edge.

\`\`\`text
OSR(Start_PB) CTU(Count_Starts,1)
\`\`\`

\`OSR\` (one-shot rising) conducts for exactly one scan when its tag transitions FALSE → TRUE. \`ONS\` is the output-instruction cousin.

## The scan-dependency trap

Edge detection is defined relative to the **previous scan**. That means the same one-shot instruction must be scanned every scan. If you put it inside conditional logic that skips scans, the "previous" value becomes stale and the edge can misfire.

## One-shots and retentive state

Use a retentive one-shot for "count each part" and a non-retentive edge for "start a batch." Ask what should happen after a power cycle. The answer is different for a part counter and a cycle start.

## Try it

The **Conveyor Jam Recovery** problem is a latch with a conditional reset. The **Traffic Light Sequencer** is a state machine built from time and edges. Both are worth solving before moving on.`,
      },
    ],
    quiz: [
      {
        question: "Which contact should be in parallel with Start_PB to build a seal-in?",
        options: ["XIO(Stop_PB)", "XIC(Motor_Run)", "XIC(Stop_PB)", "XIO(Start_PB)"],
        answer: 1,
        explanation:
          "The output tag itself is the holding contact. When the coil is energized, its own contact keeps the rung alive.",
      },
      {
        question: "Why is Stop_PB examined with XIO in the seal-in rung?",
        options: [
          "Because the stop button is momentary",
          "Because the field device is wired normally closed, so a broken wire reads as a stop",
          "Because XIC cannot be used twice in a rung",
          "Because the PLC inverts all inputs at startup",
        ],
        answer: 1,
        explanation:
          "Fail-safe wiring means healthy = TRUE. XIO makes the rung conduct only while the stop circuit is healthy.",
      },
    ],
    relatedProblems: ["seal-in-motor-starter", "conveyor-jam-recovery"],
    next: "scan-cycle",
  },
  {
    slug: "timers-without-tears",
    title: "Timers Without Tears",
    subtitle: "TON, TOF, RTO — and the reset bug that bites everyone.",
    track: "Timers & Sequencing",
    level: "Intermediate",
    minutes: 16,
    summary:
      "Understand accumulated time, done bits, retentive behavior, and how scan time quietly changes every timer in your program.",
    tags: ["TON", "TOF", "RTO", "Debounce"],
    sections: [
      {
        id: "ton",
        title: "TON: time while true",
        body: `A **TON** (Timer On Delay) accumulates time while its rung condition is TRUE. When the accumulated value reaches the preset, the \`.DN\` (done) bit sets.

\`\`\`text
XIC(Raw_Sensor) TON(Debounce_Timer,250)
XIC(Debounce_Timer.DN) OTE(Sensor_Stable)
\`\`\`

The four fields you will use constantly:

| Field | Meaning |
| --- | --- |
| \`.PRE\` | Preset in milliseconds |
| \`.ACC\` | Accumulated milliseconds |
| \`.EN\` | Enabled (rung is true) |
| \`.TT\` | Timing (true while accumulating) |
| \`.DN\` | Done (ACC ≥ PRE) |

## The reset is automatic

When the rung goes false, a TON clears \`.ACC\`, \`.DN\`, and \`.TT\`. You do **not** need a \`RES\` instruction for a normal TON. That automatic reset is exactly what makes TON a good debounce filter: one false scan and the filter restarts.

## Preset units

In Logix, timer presets are in **milliseconds**. In other platforms, a timer may have a time base (0.01 s, 0.1 s, 1 s). A preset of 250 in a 0.01 s timer means 2.5 seconds, not 250 ms. Always check the time base before you copy a number between platforms.`,
      },
      {
        id: "tof",
        title: "TOF: hold after the input drops",
        body: `A **TOF** (Timer Off Delay) sets \`.DN\` immediately when its input is TRUE, then keeps \`.DN\` TRUE for the preset time after the input goes FALSE.

\`\`\`text
XIC(Cooling_Required) TON(Cool_Timer,0)
XIC(Fan_Run) TOF(Fan_Off_Delay,30000)
XIC(Fan_Off_Delay.DN) OTE(Fan_Output)
\`\`\`

Typical uses:

- Run a cooling fan for 30 seconds after a heater turns off.
- Hold a conveyor's run signal while a part clears a photo-eye.
- Delay a fault indication after a transient.

## TOF is not a delayed start

The common mistake is expecting TOF to wait before turning on. It does the opposite: it turns on immediately and waits before turning **off**. For a delayed start, use a TON.

## Interaction with scan time

Timers advance in whole scans. With a 10 ms scan, a 250 ms timer reaches its preset somewhere between 250 and 260 ms of real time. If you need tighter timing, use a faster task or a hardware timer — not a busy loop in ladder.`,
      },
      {
        id: "rto",
        title: "RTO: retentive time",
        body: `An **RTO** (Retentive Timer) keeps its accumulated value when the rung goes false. Only a \`RES\` instruction clears it.

\`\`\`text
XIC(Motor_Run) RTO(Run_Hours,3600000)
XIC(Reset_Maint) RES(Run_Hours)
\`\`\`

This is the pattern for runtime accumulation, maintenance counters, and "how long has this pump actually run" totals.

## The forgotten reset

A retentive timer that is never reset will eventually sit at its preset forever. If your "run 10 hours then alarm" logic never alarms again after the first reset, check whether the RES is actually reachable.

## Timer presets are data

Timer presets are process parameters. Put them in a recipe or a configuration tag, not hardcoded in twenty rungs. When the mechanical engineer changes a 3-second delay to 4 seconds, you should change one value, not hunt through the program.

## Try it

The **Debounce a Noisy Sensor** problem uses a TON as a filter. The **Traffic Light Sequencer** uses three TONs and a reset cluster. The **Batch Mixer** uses a TON for its timed mix.`,
      },
    ],
    quiz: [
      {
        question: "What happens to a TON's accumulated value when its rung goes false?",
        options: [
          "It holds until RES is executed",
          "It resets automatically to zero",
          "It increments by one scan",
          "It keeps the done bit true",
        ],
        answer: 1,
        explanation:
          "A standard TON is non-retentive. A false rung resets ACC, DN, and TT. Use RTO when you need retention.",
      },
      {
        question: "A TOF with a 30 s preset and a TRUE input has what done-bit state?",
        options: ["FALSE until 30 s elapses", "TRUE", "It toggles every scan", "Undefined"],
        answer: 1,
        explanation:
          "TOF's done bit is TRUE while the input is TRUE. After the input drops, DN remains TRUE for the off-delay period.",
      },
    ],
    relatedProblems: ["debounce-noisy-sensor", "traffic-light-sequencer", "batch-mixer-state-machine"],
    next: "analog-signals",
  },
  {
    slug: "scan-cycle",
    title: "The Scan Cycle Is the Whole Game",
    subtitle: "Why the PLC's world is a sequence of snapshots, not a stream.",
    track: "Relay Logic Foundations",
    level: "Foundation",
    minutes: 9,
    summary:
      "A practical tour of the input image, program scan, output image, watchdog, and first-scan bit — the rules every PLC programmer must internalize.",
    tags: ["Scan cycle", "S:FS", "Watchdog"],
    sections: [
      {
        id: "cycle",
        title: "Four steps, forever",
        body: `A PLC repeats the same loop thousands of times per second:

1. **Read inputs** into an input image table.
2. **Execute the program** from top to bottom.
3. **Write outputs** from the output image table.
4. **Advance the clock** and repeat.

Your logic never sees a live wire. It sees a **snapshot** taken at the start of the scan. If an input changes halfway through the program, you will not see the new value until the next scan.

## Why this matters

- Two rungs can read the same input and get the same value, even if the physical input changed between them.
- Writing an output tag does not instantly move the physical relay. The output image is flushed at the end.
- A rung that writes a tag affects later rungs in the **same** scan. Order is semantics, not formatting.

## The scan is deterministic

Given the same inputs, the same program, and the same scan time, a PLC produces the same outputs every time. That determinism is why Rungly can grade your logic against exact waveforms. It is also why "it worked once" is not evidence.`,
      },
      {
        id: "first-scan",
        title: "First scan and initialization",
        body: `On startup, the controller runs one scan with the **first-scan bit** set. In Logix this is \`S:FS\`. Use it to initialize state that must not carry over from a previous run.

\`\`\`text
XIC(S:FS) OTL(Red)
XIC(S:FS) MOV(0,Cycle_Time)
\`\`\`

## Do not put your whole program on first scan

A common anti-pattern is wrapping all logic in \`XIC(S:FS)\`. That means it runs exactly once and then never again. First-scan logic is for initialization, not normal operation.

## What survives a power cycle?

Ask this for every tag:

- Is it retentive? Then it keeps its value across a power loss.
- Is it non-retentive? Then it resets to its configured initial value.
- Is it a physical output? The output module's safe state depends on hardware configuration.

A seal-in built from a non-retentive tag will drop out on power loss. That is usually the safe choice for a motor. A part counter should be retentive. Neither answer is universal.`,
      },
      {
        id: "watchdog",
        title: "Watchdogs and scan overruns",
        body: `A PLC has a **watchdog timer** that expects the scan to finish within a configured limit. If the program gets stuck — an infinite loop, a blocked instruction, a pathological amount of math — the watchdog trips and the controller faults.

In Structured Text, a \`WHILE\` loop is the usual suspect:

\`\`\`text
WHILE Sensor_A <> Sensor_B DO
  (* This never exits if the sensors never agree. *)
END_WHILE;
\`\`\`

Never write an unbounded loop around live I/O. The PLC cannot update I/O while it is stuck in your loop. Use a state machine that returns each scan.

## Rungly's watchdog

The Rungly engine caps operations per scan at 200,000 and reports a **Scan Watchdog Timeout** verdict. That is deliberately more forgiving than a real controller, but the failure mode is the same: your logic never reached the end of the program.

## Scan-time budgeting

- A 10 ms scan is 10,000 µs of budget for the entire program.
- A few hundred simple rungs are usually fine.
- Heavy floating-point math, string manipulation, and nested loops are where you run out.
- Measure, do not guess. Rungly reports average scan time on every submission.`,
      },
    ],
    quiz: [
      {
        question: "When does an output tag change the physical output?",
        options: [
          "Immediately when the OTE instruction executes",
          "At the end of the scan when the output image is flushed",
          "Only on the first scan",
          "Only when the watchdog resets",
        ],
        answer: 1,
        explanation:
          "Program writes go to the output image table; the I/O system flushes it at the end of the scan.",
      },
      {
        question: "What is S:FS used for?",
        options: [
          "A fast scan mode",
          "A first-scan initialization pulse",
          "A safety fail-safe bit",
          "A scan-time measurement",
        ],
        answer: 1,
        explanation:
          "S:FS is TRUE for exactly one scan after startup. It is used for initialization, not continuous logic.",
      },
    ],
    relatedProblems: ["traffic-light-sequencer", "seal-in-motor-starter"],
    next: "timers-without-tears",
  },
  {
    slug: "analog-signals",
    title: "Analog Signals: Scaling & Hysteresis",
    subtitle: "From raw counts to engineering units, without the chattering valve.",
    track: "Analog & Process Control",
    level: "Intermediate",
    minutes: 15,
    summary:
      "Scale 4–20 mA and 0–10 V signals, choose a deadband, clamp bad data, and avoid the two classic analog-control failure modes.",
    tags: ["Analog", "SCP", "Hysteresis", "Filtering"],
    sections: [
      {
        id: "raw-to-eu",
        title: "Raw counts to engineering units",
        body: `An analog input gives you **counts**, not litres or degrees. Scaling maps the raw range to an engineering range:

\`\`\`text
Scaled = (Raw - InMin) / (InMax - InMin) * (OutMax - OutMin) + OutMin
\`\`\`

In Logix, the **SCP** instruction does this for you:

\`\`\`text
SCP(Raw_Input,0,32767,0,100,Scaled_Percent)
\`\`\`

## Know your card

| Platform | Typical 4–20 mA raw range |
| --- | --- |
| Rockwell Logix 16-bit | 0–32767 |
| Siemens S7 | 0–27648 |
| Many generic 12-bit cards | 0–4095 |

Copying a scaling block between platforms is one of the most common commissioning bugs. The number is plausible, and every reading is quietly wrong.

## Force REAL math

If both operands are integers, many PLCs perform integer division. \`Raw / 32767\` can evaluate to 0. Write \`32767.0\` or use a REAL intermediate tag.

## Clamp bad data

A failed transmitter can drive the raw value out of range. Always clamp the scaled result:

\`\`\`text
Scaled := LIMIT(0.0, (Raw / 32767.0) * 100.0, 100.0);
\`\`\`

An unclamped value above 100 can overflow a tank, trip a heater, or produce a nonsensical HMI faceplate. Clamping is not cosmetic.`,
      },
      {
        id: "deadband",
        title: "Deadband, hysteresis, and hunting",
        body: `If you open a fill valve below 30 % and close it above 30 %, the valve will chatter around 30 % forever. Every solenoid cycle is wear, heat, and noise.

A **deadband** (hysteresis) makes the controller switch at two different thresholds:

- Below 30 %: open.
- Above 70 %: close.
- Between: hold the current state.

\`\`\`text
LES(Tank_Level,30) OTL(Fill_Valve)
GRT(Tank_Level,70) OTU(Fill_Valve)
\`\`\`

The band must be wider than the sensor noise plus the process dead time. If the sensor jitters ±2 % and the valve takes 5 seconds to affect the level, a 2 % band will hunt.

## Hysteresis vs. PID

Hysteresis is a bang-bang controller. It is perfect for fill/drain, sump pumps, and temperature on/off control. It is the wrong tool for a reactor temperature that must hold ±0.5 °C. Use PID there, and still put a deadband around the final output if the actuator is discrete.

## State, not sensor

Use a latch or an IF/ELSIF with no ELSE. The "hold" behavior is the entire point. Writing the valve from the sensor every scan destroys the deadband.`,
      },
      {
        id: "filtering",
        title: "Filtering and bad-data detection",
        body: `Real analog signals are noisy. Two practical filters:

**Moving average** — average the last N samples. Simple, but adds lag.
**First-order low-pass** — \`Filtered := Filtered + Alpha * (Raw - Filtered)\`, where Alpha controls responsiveness.

For discrete sensors, a TON debounce is usually enough. For analog process values, a first-order filter is common.

## Detect a dead transmitter

A live 4–20 mA loop sits between 4 and 20 mA. A raw value pinned at 0 or at full scale often means an open wire, a short, or a failed card. Add range checks and a **channel-fault** tag:

\`\`\`text
IF Raw_Input < 100 OR Raw_Input > 32600 THEN
  Channel_Fault := TRUE;
END_IF;
\`\`\`

## Put it together

A robust analog loop has four layers:

1. **Scale** raw counts to engineering units.
2. **Filter** noise.
3. **Clamp** and detect invalid data.
4. **Control** with hysteresis or PID, with a fail-safe default when the channel is bad.

## Try it

The **Tank Level Hysteresis** and **4–20 mA Scaling** problems are direct exercises. The **Batch Mixer** adds analog thresholds to a state machine.`,
      },
    ],
    quiz: [
      {
        question: "Why should you write 32767.0 instead of 32767 in a scaling formula?",
        options: [
          "It is faster",
          "To force floating-point division instead of integer division",
          "Because 32767 is not a valid integer",
          "To prevent the watchdog from tripping",
        ],
        answer: 1,
        explanation:
          "Integer division can truncate to 0 or 1. A REAL literal forces floating-point math.",
      },
      {
        question: "What does a deadband do?",
        options: [
          "Increases the scan rate",
          "Uses two thresholds and holds state between them to prevent chatter",
          "Filters electrical noise from the input card",
          "Converts 4–20 mA to 0–10 V",
        ],
        answer: 1,
        explanation:
          "Hysteresis uses separate on/off thresholds so the output does not toggle around a single setpoint.",
      },
    ],
    relatedProblems: ["tank-level-hysteresis", "4-20ma-scaling", "batch-mixer-state-machine"],
    next: "timers-without-tears",
  },
];

export const tracks: Track[] = [
  {
    slug: "relay-logic-foundations",
    title: "Relay Logic Foundations",
    description:
      "The patterns every controls engineer is expected to know cold: seal-ins, interlocks, edges, and the scan cycle.",
    level: "Foundation",
    minutes: 23,
    accent: "emerald",
    lessons: ["relay-logic-foundations", "scan-cycle"],
    badge: "Bit Wizard",
  },
  {
    slug: "timers-and-sequencing",
    title: "Timers & Sequencing",
    description:
      "Build debounce filters, on/off delays, retentive run-hour meters, and deterministic sequences that never overlap.",
    level: "Intermediate",
    minutes: 16,
    accent: "amber",
    lessons: ["timers-without-tears"],
    badge: "Sequence Smith",
  },
  {
    slug: "analog-and-process",
    title: "Analog & Process Control",
    description:
      "Scale raw counts, clamp bad transmitters, add deadbands, and keep valves from chattering themselves to death.",
    level: "Intermediate",
    minutes: 15,
    accent: "cyan",
    lessons: ["analog-signals"],
    badge: "Loop Tuner",
  },
];

export function getLessonBySlug(slug: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.slug === slug);
}

export function getTrackBySlug(slug: string): Track | undefined {
  return tracks.find((track) => track.slug === slug);
}

export function getLessonsForTrack(slug: string): Lesson[] {
  const track = getTrackBySlug(slug);
  if (!track) return [];
  return track.lessons
    .map((lessonSlug) => getLessonBySlug(lessonSlug))
    .filter((lesson): lesson is Lesson => Boolean(lesson));
}

export const lessonTags = Array.from(new Set(lessons.flatMap((lesson) => lesson.tags))).sort();
