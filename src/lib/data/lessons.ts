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
  {
    slug: "iec-languages",
    title: "Ladder, FBD, SFC, ST & IL",
    subtitle: "The IEC 61131-3 languages and when each one earns its place.",
    track: "PLC Languages",
    level: "Foundation",
    minutes: 15,
    summary:
      "Understand the five IEC PLC languages, how they compile to the same scan engine, and how to choose a language based on the problem instead of habit.",
    tags: ["FBD", "SFC", "Instruction List", "Structured Text"],
    sections: [
      {
        id: "same-engine",
        title: "One controller, five views",
        body: `A PLC does not care which editor you used. Ladder, Function Block Diagram, Sequential Function Chart, Structured Text, and Instruction List all become executable logic in the same scan. The choice is about **readability and maintainability**, not raw capability.

- **Ladder (LD)** — best for interlocks, motor starters, field wiring, and maintenance techs.
- **Function Block Diagram (FBD)** — best for signal flow, analog handling, and reusable blocks.
- **Sequential Function Chart (SFC)** — best for step/transition sequences with clear states.
- **Structured Text (ST)** — best for math, loops, recipes, and data handling.
- **Instruction List (IL)** — compact low-level mnemonic code; useful for legacy programs and precise accumulator logic.

## The field reality

Most plants mix languages. A packaging line may use Ladder for safety and motors, FBD for analog scaling, SFC for the recipe sequence, and ST for calculations. The skill is reading the whole program, not defending one editor.`,
      },
      {
        id: "fbd",
        title: "Function Block Diagram",
        body: `FBD draws logic as a signal-flow diagram. Blocks have inputs on the left and outputs on the right. Wires connect tags and block outputs.

\`\`\`text
Raw_Input ──[ SCP ]── Scaled_Value
Enable ─────[ AND ]── Fill_Valve
Level < 30 ─┘
\`\`\`

FBD is excellent for analog chains because the data path is obvious. It becomes hard to read when the same output is driven from several places or when the diagram becomes a spider web.

## Execution order

Blocks execute in a deterministic order. Do not assume a block on the right executes before a block below it. Use explicit intermediate tags when the order matters.`,
      },
      {
        id: "sfc",
        title: "Sequential Function Chart",
        body: `SFC models a process as **steps** connected by **transitions**. A step is active or inactive. A transition is a condition that moves execution to the next step.

\`\`\`text
[ Idle ] -- Start --> [ Fill ] -- Level >= 80 --> [ Mix ] -- 5 min --> [ Drain ]
\`\`\`

SFC is the clearest language for batch sequences and state machines. The danger is putting too much logic inside a single step. Keep actions small and make transitions explicit. Always define what happens on abort, reset, and power-up.`,
      },
      {
        id: "il",
        title: "Instruction List",
        body: `Instruction List is the assembly language of PLCs. It uses a accumulator and mnemonics:

\`\`\`text
LD   Start_PB
OR   Motor_Run
ANDN Stop_PB
ST   Motor_Run
\`\`\`

IL is compact and deterministic, but it is harder to review than Ladder or ST. Modern projects should prefer a higher-level language unless you are maintaining legacy code or need precise accumulator behavior.

## The common rule

Every language still obeys the same constraints: scan order, one output write per scan, retentive state, and deterministic timing. Learn the engine once; the editors become notation.`,
      },
    ],
    quiz: [
      {
        question: "Which language is usually clearest for a step-by-step batch sequence?",
        options: ["Instruction List", "Sequential Function Chart", "Ladder with no comments", "A single Structured Text file with no states"],
        answer: 1,
        explanation:
          "SFC makes steps and transitions explicit, which is exactly what a batch sequence needs.",
      },
      {
        question: "What is the main advantage of FBD for analog signals?",
        options: [
          "It runs faster than every other language",
          "The signal path from raw input to scaled output is visually obvious",
          "It cannot create scan-order bugs",
          "It removes the need for tag names",
        ],
        answer: 1,
        explanation:
          "FBD is a data-flow diagram, so analog scaling and block wiring are easier to inspect.",
      },
    ],
    relatedProblems: ["4-20ma-scaling", "batch-mixer-state-machine", "traffic-light-sequencer"],
  },
  {
    slug: "hmi-design-that-works",
    title: "HMI Design That Works at 2 A.M.",
    subtitle: "Hierarchy, color, alarms, and the operator's actual job.",
    track: "HMI & SCADA",
    level: "Foundation",
    minutes: 15,
    summary:
      "Design operator screens around decisions and actions, not around the P&ID. Build hierarchy, use color with restraint, and make abnormal situations obvious.",
    tags: ["HMI", "UX", "Alarms", "Situational awareness"],
    sections: [
      {
        id: "operator-job",
        title: "Design for the operator's job",
        body: `An HMI is not a live P&ID and it is not a tag dump. The operator needs to answer three questions quickly:

1. What is the process doing?
2. What is abnormal?
3. What should I do next?

Start with the tasks: start a batch, recover a jam, acknowledge an alarm, switch a recipe, put the line in a safe state. Every screen should support one of those tasks. If a widget does not help an operator decide or act, it is decoration.

## Hierarchy

Use a small number of levels:

- **Overview** — plant or line status at a glance
- **Area** — one process cell or machine
- **Detail** — a loop, drive, or device
- **Diagnostics** — engineering and maintenance data

Navigation should be predictable. An operator should never wonder whether Back means "previous screen" or "abort the batch."`,
      },
      {
        id: "color",
        title: "Color is a signal, not a theme",
        body: `Reserve strong color for state and alarms. If every button, border, and title is colorful, nothing stands out.

- **Gray/neutral** — normal, available, informational
- **Green** — running or healthy, only if green is not also used for decoration
- **Amber** — warning, attention, abnormal but not immediately dangerous
- **Red** — critical alarm or stopped/faulted equipment
- **Blue** — selected, navigation, or a deliberate operator action

## Contrast and vision

Test the screen at a distance, in glare, and on the actual panel. Do not rely on color alone. Pair color with text, shape, or position. A red dot is not an alarm message. A status word plus a shape is.

## The squint test

Step back and squint. Can you still tell what is running, what is stopped, and what needs attention? If not, the hierarchy is not strong enough.`,
      },
      {
        id: "alarms",
        title: "Alarms that do not become wallpaper",
        body: `An alarm should describe an abnormal condition that requires an operator response. A tag crossing a threshold is not automatically an alarm.

Use ISA 18.2-style discipline:

- Rationalize every alarm: cause, consequence, response, time to respond.
- Prioritize by consequence and urgency, not by how annoying the tag is.
- Avoid duplicate alarms for the same physical condition.
- Provide a clear acknowledged/unacknowledged state.
- Design for flood conditions: group, sort, and suppress downstream noise.

## The test

When the line trips at 2 a.m., the first screen should tell the operator what happened, where it happened, and what to check first. That is the product.`,
      },
    ],
    quiz: [
      {
        question: "What is the primary purpose of an HMI screen?",
        options: ["Display every PLC tag", "Replace the P&ID", "Help the operator decide and act", "Look visually impressive"],
        answer: 2,
        explanation: "HMI design starts with operator tasks and decisions, not with the tag database.",
      },
      {
        question: "Why should color not be the only indicator of an alarm?",
        options: [
          "Color costs more engineering time",
          "Operators may be color-blind or working in glare, and color alone can be missed",
          "Alarms are always red",
          "PLC tags cannot have colors",
        ],
        answer: 1,
        explanation: "Use text, shape, and position alongside color so the state is unmistakable.",
      },
    ],
    relatedProblems: ["conveyor-jam-recovery", "tank-level-hysteresis"],
  },
  {
    slug: "alarm-management",
    title: "Alarm Management & Operator Response",
    subtitle: "Rationalize, prioritize, and survive an alarm flood.",
    track: "HMI & SCADA",
    level: "Intermediate",
    minutes: 14,
    summary:
      "Turn raw threshold events into a usable alarm system with cause, consequence, response, priority, and flood handling.",
    tags: ["Alarms", "ISA 18.2", "Operations"],
    sections: [
      {
        id: "rationalize",
        title: "Rationalize before you configure",
        body: `For every proposed alarm, write down:

- **Cause** — what physically happened
- **Consequence** — what happens if no one responds
- **Response** — what the operator should do
- **Time to respond** — how long they have

If you cannot fill in the response, it is an event or a diagnostic, not an alarm. If you cannot explain the consequence, the priority is guesswork.

## Priority is not severity alone

A high-pressure trip may be critical because it can damage equipment. A nuisance high-temperature warning may be low priority because it self-corrects. Priority combines consequence, urgency, and the operator's ability to act.`,
      },
      {
        id: "flood",
        title: "Alarm flood and shelving",
        body: `When a compressor trips, fifty downstream alarms can appear in seconds. The operator cannot act on all of them. Good systems suppress consequential alarms and point to the root cause.

Techniques:

- First-out and cause-and-effect grouping
- Alarm shelving with an expiry and audit trail
- Deadband and on-delay to prevent chattering
- Suppression when equipment is intentionally stopped
- Separate diagnostics from operator alarms

## Measure the system

Track alarms per hour, standing alarms, stale alarms, and the top ten most frequent alarms. A healthy system is quiet when the plant is healthy.`,
      },
      {
        id: "response",
        title: "Design the response",
        body: `The alarm list should lead to an action. Link the alarm to the relevant screen, procedure, or device. The operator should not have to search through a tag browser while the line is down.

## Test the abnormal path

Run alarm drills. Force a sensor, trip a drive, disconnect a network cable, and watch how the screens behave. The abnormal path is the product. The normal path is easy.`,
      },
    ],
    quiz: [
      {
        question: "Which item makes a threshold event a legitimate alarm?",
        options: ["It appears in the PLC tag database", "It has a defined operator response", "It is easy to configure", "It uses a red color"],
        answer: 1,
        explanation: "An alarm requires an abnormal condition and a meaningful operator response.",
      },
      {
        question: "What is a useful first step during an alarm flood?",
        options: ["Show every alarm at once", "Suppress consequential alarms and identify the root cause", "Disable all alarms", "Increase the scan rate"],
        answer: 1,
        explanation: "Grouping and suppression help operators find the initiating cause instead of chasing downstream noise.",
      },
    ],
    relatedProblems: ["sensor-disagreement-trip", "conveyor-jam-recovery"],
  },
  {
    slug: "scada-architecture",
    title: "SCADA Architecture & Tag Strategy",
    subtitle: "Tags, historians, redundancy, and the data path from plant to screen.",
    track: "HMI & SCADA",
    level: "Intermediate",
    minutes: 18,
    summary:
      "Understand SCADA servers, tag providers, historians, alarm services, redundancy, and how a clean tag model keeps an operations system maintainable.",
    tags: ["SCADA", "Historian", "Tag design", "Redundancy"],
    sections: [
      {
        id: "components",
        title: "The SCADA stack",
        body: `A SCADA system is more than a mimic. Typical components:

- **Communications drivers** — talk to PLCs, RTUs, and gateways
- **Tag database** — defines names, types, scaling, and deadbands
- **Alarm engine** — evaluates conditions and tracks acknowledgement
- **Historian** — stores time-series data for trends and reports
- **HMI clients** — render screens and accept operator actions
- **Security and audit** — identity, roles, and change history

The tag database is the contract between the plant and every screen, report, and integration. Treat it like an API.`,
      },
      {
        id: "tags",
        title: "Tag naming and modeling",
        body: `Use hierarchical, intention-revealing names:

\`\`\`text
Plant/Area/Equipment/Measurement
Plant/Utilities/Boiler1/SteamPressure
Line2/Filler/Motor/Speed
\`\`\`

Avoid duplicate tags that represent the same physical value. Avoid scaling in the HMI if the PLC can publish engineering units. Define quality, timestamp, and deadband behavior up front.

## Historian choices

Not every tag needs to be historized. Record the values operators trend, the values engineers troubleshoot with, and the values reports require. Store raw values only as long as you need them; aggregate older data.`,
      },
      {
        id: "redundancy",
        title: "Redundancy and failure modes",
        body: `Redundancy is not a checkbox. Decide what happens when:

- the PLC link drops
- the SCADA server fails
- the historian disk fills
- the network partitions
- the operator loses the HMI client

Good SCADA design degrades gracefully. The PLC should keep running safely without the HMI. The HMI should show stale/uncertain data honestly instead of pretending everything is fine.`,
      },
    ],
    quiz: [
      {
        question: "What is the tag database in a SCADA system?",
        options: ["A list of screens", "The contract between plant data and screens, alarms, trends, and integrations", "A backup of the PLC program", "A network switch configuration"],
        answer: 1,
        explanation: "The tag model defines the names, types, quality, and meaning of every signal consumed by SCADA.",
      },
      {
        question: "What should the HMI show when a PLC link is lost?",
        options: ["The last value as if it were live", "An honest stale/uncertain state with timestamp", "A random value", "Nothing at all"],
        answer: 1,
        explanation: "Operators need to know data quality and freshness so they can make safe decisions.",
      },
    ],
    relatedProblems: ["tank-level-hysteresis", "sensor-disagreement-trip"],
  },
  {
    slug: "industrial-protocols",
    title: "Industrial Protocols & Network Design",
    subtitle: "EtherNet/IP, Modbus TCP, OPC UA, MQTT, and where each belongs.",
    track: "Industrial Networking",
    level: "Intermediate",
    minutes: 16,
    summary:
      "Compare the protocols used between PLCs, HMIs, SCADA, MES, and enterprise systems, and design a network that is segmented, observable, and maintainable.",
    tags: ["EtherNet/IP", "Modbus TCP", "OPC UA", "MQTT", "Networking"],
    sections: [
      {
        id: "protocols",
        title: "Protocols by job",
        body: `- **EtherNet/IP** — CIP-based industrial Ethernet, common for Logix and many drives.
- **Modbus TCP** — simple request/response, ubiquitous in meters, drives, and legacy devices.
- **OPC UA** — structured, secure, discoverable, and good for SCADA/MES integration.
- **MQTT** — publish/subscribe, useful for telemetry and constrained or distributed sites.
- **REST/JSON** — common between MES, ERP, and web applications.

The right protocol depends on the data, the timing, the devices, and the security boundary. Do not use a cloud telemetry protocol as a safety interlock.`,
      },
      {
        id: "design",
        title: "Network design",
        body: `Segment by function and trust:

- Control network for PLC-to-I/O and PLC-to-drive traffic
- Operations network for HMIs and SCADA
- DMZ for data exchange with IT
- Enterprise network for ERP and business systems

Use managed switches, VLANs, firewalls, and documented conduit rules. Avoid daisy-chaining an entire line through one unmanaged switch. Label ports. Record IP addresses. Monitor link state.`,
      },
      {
        id: "troubleshoot",
        title: "Troubleshooting without guessing",
        body: `A network problem is a physical problem until proven otherwise. Check power, cabling, link lights, port errors, duplex, and IP configuration before rewriting the PLC.

Keep a baseline: who talks to whom, on which protocol, at what rate, and what happens when a link drops. A packet capture or a managed-switch port mirror is often more useful than another hour of ladder review.`,
      },
    ],
    quiz: [
      {
        question: "Which protocol is most commonly used for modern structured SCADA/MES data exchange?",
        options: ["Modbus RTU", "OPC UA", "DH+", "A proprietary serial cable"],
        answer: 1,
        explanation: "OPC UA provides structured data, discovery, and security suitable for higher-level integration.",
      },
      {
        question: "Why segment the control network from the enterprise network?",
        options: ["To make cables shorter", "To limit blast radius and control data flow through a DMZ", "Because PLCs cannot use Ethernet", "To prevent all remote access permanently"],
        answer: 1,
        explanation: "Segmentation and a DMZ reduce exposure and make data exchange intentional and auditable.",
      },
    ],
    relatedProblems: ["sensor-disagreement-trip", "4-20ma-scaling"],
  },
  {
    slug: "mes-erp-integration",
    title: "MES, SQL, REST & ERP Integration",
    subtitle: "From work order to production record with a clean data contract.",
    track: "MES & Integration",
    level: "Intermediate",
    minutes: 17,
    summary:
      "Learn what an MES does, how SQL and REST APIs move production data, and how to integrate with an ERP without turning the plant into a brittle spreadsheet.",
    tags: ["MES", "SQL", "REST", "ERP", ".NET"],
    sections: [
      {
        id: "mes",
        title: "What MES owns",
        body: `A Manufacturing Execution System sits between the plant and the business. It typically owns:

- work orders and production scheduling
- material and recipe verification
- equipment state and OEE
- genealogy and traceability
- quality holds and nonconformance
- operator instructions and labor

The MES is not a PLC and should not close a safety loop. It coordinates production; the controller owns deterministic machine behavior.`,
      },
      {
        id: "interfaces",
        title: "SQL and REST as contracts",
        body: `Use a stable data model and explicit interfaces:

\`\`\`sql
SELECT work_order, item, quantity_good, quantity_scrap
FROM production_runs
WHERE line_id = 'LINE-02' AND shift = 'NIGHT';
\`\`\`

\`\`\`http
GET /api/workorders?line=LINE-02&status=released
POST /api/production/confirm
\`\`\`

A good integration defines identifiers, timestamps, units, error handling, and idempotency. A bad integration assumes the network is always up and every message arrives exactly once.`,
      },
      {
        id: "erp",
        title: "ERP integration without fragility",
        body: `ERP systems such as SAP, NetSuite, or Microsoft Dynamics usually care about orders, inventory, purchasing, and finance. The plant cares about runs, scrap, downtime, and quality.

Map the vocabulary explicitly. Decide which system is the source of truth for each field. Queue messages. Retry with backoff. Record failures. Never let an ERP outage stop a machine from safely finishing a batch.`,
      },
    ],
    quiz: [
      {
        question: "What should own deterministic machine safety behavior?",
        options: ["The ERP", "The MES", "The PLC or safety controller", "The SQL database"],
        answer: 2,
        explanation: "Safety and deterministic control stay in the controller; MES/ERP coordinate production data.",
      },
      {
        question: "Why should integration messages be idempotent?",
        options: ["To make them shorter", "So retries do not duplicate production records", "So the ERP can ignore them", "So they do not need timestamps"],
        answer: 1,
        explanation: "Networks fail and messages retry; idempotency prevents duplicate transactions.",
      },
    ],
    relatedProblems: ["batch-mixer-state-machine", "conveyor-jam-recovery"],
  },
  {
    slug: "ot-security-foundations",
    title: "OT Cybersecurity Foundations",
    subtitle: "Availability first, then integrity, then confidentiality.",
    track: "OT Cybersecurity",
    level: "Foundation",
    minutes: 18,
    summary:
      "Understand why OT security is different from IT, how the Purdue model frames the plant, and where identity, segmentation, and asset inventory fit.",
    tags: ["OT security", "Purdue model", "Zones", "Conduits"],
    sections: [
      {
        id: "it-vs-ot",
        title: "IT and OT are not the same risk problem",
        body: `IT security often prioritizes confidentiality, then integrity, then availability. OT usually inverts that: **availability and safety come first**. A patched server is useful; a stopped production line can be dangerous and expensive.

OT constraints:

- long-lived equipment and unsupported operating systems
- deterministic, real-time traffic
- physical consequences
- remote vendors and maintenance contractors
- safety systems that must remain independent

Security controls must not break the process. But "we cannot patch" is not a security strategy.`,
      },
      {
        id: "purdue",
        title: "The Purdue model and zones",
        body: `The Purdue reference model is a useful map:

- Level 0 — physical process
- Level 1 — controllers, I/O, safety
- Level 2 — HMIs, engineering workstations
- Level 3 — site operations, historians, MES
- Level 3.5 — DMZ
- Level 4–5 — enterprise and cloud

Group assets into **zones** by trust and function. Connect zones through **conduits** with explicit rules. A flat network where the ERP server can reach a PLC is not a zone model; it is a blast radius.`,
      },
      {
        id: "inventory",
        title: "You cannot protect what you cannot see",
        body: `Maintain an asset inventory: make, model, firmware, IP address, owner, protocols, patch level, and criticality. Include HMIs, switches, historians, engineering laptops, and remote access gateways. Unknown assets are the real starting point of most incidents.

## Identity and least privilege

Use named accounts, role-based access, MFA where possible, and time-limited vendor access. Never share a single "admin" password across the plant.`,
      },
    ],
    quiz: [
      {
        question: "What is usually the highest priority in OT security?",
        options: ["Confidentiality", "Availability and safety", "Marketing data", "Password complexity only"],
        answer: 1,
        explanation: "OT security protects physical processes where downtime and unsafe behavior can have real-world consequences.",
      },
      {
        question: "What is a conduit in a zone model?",
        options: ["A physical cable tray", "A controlled communication path between zones", "A PLC programming language", "A backup server"],
        answer: 1,
        explanation: "Conduits define and restrict the traffic allowed between zones.",
      },
    ],
    relatedProblems: ["sensor-disagreement-trip", "conveyor-jam-recovery"],
  },
  {
    slug: "ot-segmentation-remote-access",
    title: "Segmentation, Firewalls & Secure Remote Access",
    subtitle: "Keep the plant reachable without flattening the network.",
    track: "OT Cybersecurity",
    level: "Intermediate",
    minutes: 20,
    summary:
      "Design zones and conduits, place a DMZ correctly, and give vendors temporary access that is auditable and revocable.",
    tags: ["Firewalls", "DMZ", "VPN", "Remote access"],
    sections: [
      {
        id: "segmentation",
        title: "Segmentation that operators can live with",
        body: `Segment by function and trust, not by convenience. A typical pattern:

\`\`\`text
PLC / safety cell  ──  cell switch  ──  line firewall
HMI / engineering  ──  operations VLAN
Historian / MES    ──  site DMZ
ERP / cloud        ──  enterprise firewall
\`\`\`

Rules should be explicit and documented: source, destination, protocol, port, purpose, owner, review date. Default deny between zones. Allow only the flows the process needs.`,
      },
      {
        id: "remote",
        title: "Remote access without a permanent hole",
        body: `Remote vendor access is one of the most common attack paths. Use a broker or jump host in the DMZ, not a direct VPN into the control network.

Requirements:

- named accounts and MFA
- time-limited sessions
- approval workflow
- session recording and logs
- least privilege and protocol restrictions
- automatic expiry
- emergency disable

## Test the path

Bring in a contractor and review the logs together. If you cannot explain every session and every command, the access path is not controlled.`,
      },
      {
        id: "monitoring",
        title: "Monitor the conduit",
        body: `Firewalls are not enough. Monitor east-west traffic, new endpoints, unusual protocols, and changes to PLC logic. A baseline of normal traffic is one of the highest-value OT security assets.

Alert on:

- a new device talking to a PLC
- engineering software connecting outside a maintenance window
- a PLC program download
- a firewall rule change
- repeated failed logins
- a vendor session outside its approved window`,
      },
    ],
    quiz: [
      {
        question: "Where should vendor remote access terminate?",
        options: ["Directly on the PLC network", "A controlled jump host or broker in the DMZ", "The ERP database", "The safety controller"],
        answer: 1,
        explanation: "A DMZ broker provides a controlled, auditable path without exposing the control network directly.",
      },
      {
        question: "What should be documented for every firewall rule?",
        options: ["Only the port", "Source, destination, protocol, purpose, owner, and review date", "The switch color", "The PLC scan time"],
        answer: 1,
        explanation: "A rule without a purpose and owner becomes permanent technical debt and an unnecessary exposure.",
      },
    ],
    relatedProblems: ["sensor-disagreement-trip", "4-20ma-scaling"],
  },
  {
    slug: "plc-hardening-backups",
    title: "PLC Hardening, Backups & Change Control",
    subtitle: "Protect the controller, the program, and the ability to recover.",
    track: "OT Cybersecurity",
    level: "Intermediate",
    minutes: 16,
    summary:
      "Reduce the PLC attack surface, protect engineering access, verify backups, and make program changes auditable.",
    tags: ["PLC hardening", "Backups", "Change control"],
    sections: [
      {
        id: "attack-surface",
        title: "Know the attack surface",
        body: `A modern controller exposes more than ladder logic: web servers, FTP, SNMP, CIP services, USB ports, firmware update paths, and engineering protocols. Turn off what you do not need.

Baseline:

- disable unused services and ports
- change default credentials and remove defaults
- restrict programming access by role and network path
- protect physical ports and key switches
- keep firmware supported and documented
- log program downloads and mode changes`,
      },
      {
        id: "backups",
        title: "Backups are not a file on someone's laptop",
        body: `A recoverable backup includes the program, comments, tag database, firmware version, HMI project, network configuration, and the procedure to restore it.

Store copies offline and off-site. Test restoration on a spare controller or simulator. Record the date, source, version, and person who verified it. An untested backup is a hope, not a control.`,
      },
      {
        id: "change",
        title: "Change control that engineers will follow",
        body: `Make the safe path the easy path:

- version control or documented archive for every program
- change request with reason, risk, and rollback plan
- peer review for safety and sequence changes
- test evidence from a simulator or dry run
- post-change verification and updated drawings
- audit trail of who downloaded what and when

If the process takes three hours to change one timer, people will bypass it. Design a lightweight path for low-risk changes and a rigorous path for safety-critical ones.`,
      },
    ],
    quiz: [
      {
        question: "What is a valid PLC backup?",
        options: ["Only the ladder file", "Program, comments, tags, firmware, HMI, network config, and restore procedure", "A screenshot of the HMI", "A printed wiring diagram"],
        answer: 1,
        explanation: "Recovery requires the full project and the knowledge to restore it, not just one source file.",
      },
      {
        question: "Why test a backup restoration?",
        options: ["To fill time during a shutdown", "To prove the backup is usable before an emergency", "To make the file larger", "To avoid change control"],
        answer: 1,
        explanation: "An untested backup may be incomplete or incompatible when it is needed most.",
      },
    ],
    relatedProblems: ["seal-in-motor-starter", "sensor-disagreement-trip"],
  },
  {
    slug: "ot-incident-response",
    title: "OT Incident Response",
    subtitle: "Detect, contain, recover, and learn without making it worse.",
    track: "OT Cybersecurity",
    level: "Advanced",
    minutes: 18,
    summary:
      "Build an OT incident response playbook that protects people and production first, isolates safely, and restores with evidence.",
    tags: ["Incident response", "Forensics", "Recovery", "Playbooks"],
    sections: [
      {
        id: "triage",
        title: "Triage with the process in the room",
        body: `An OT incident is not just an IT ticket. Start with people and process:

1. Is anyone at risk?
2. Is the process in a safe state?
3. What is the blast radius?
4. What evidence do we need to preserve?
5. Who has authority to stop production?

Do not rush to reboot or reimage a controller. That may destroy the evidence and the only copy of the running program.`,
      },
      {
        id: "contain",
        title: "Contain without flattening the plant",
        body: `Containment options include isolating a cell, blocking a firewall conduit, disabling a remote session, or moving to manual operation. Choose the least disruptive action that stops the spread.

Emergency changes need a named decision-maker and a communication path. Pre-write the first 30 minutes of the playbook so no one is inventing it during the incident.`,
      },
      {
        id: "recover",
        title: "Recover and learn",
        body: `Recovery is a controlled engineering activity:

- restore from a verified backup
- validate firmware and configuration
- test I/O and safety functions
- run a dry cycle before production
- monitor for recurrence
- preserve logs and a timeline

Afterward, run a blameless review. Update the asset inventory, firewall rules, detection content, backups, and training. The incident is not closed when the line restarts; it is closed when the same path is less likely to work again.`,
      },
    ],
    quiz: [
      {
        question: "What should come first in an OT incident?",
        options: ["Reimage every server", "Protect people and put the process in a safe state", "Delete all logs", "Email the vendor"],
        answer: 1,
        explanation: "Safety and process stability precede forensic or IT-centric recovery steps.",
      },
      {
        question: "Why preserve evidence before rebooting?",
        options: ["To make the incident last longer", "To understand the cause and prevent recurrence", "Because reboots are forbidden", "To avoid backups"],
        answer: 1,
        explanation: "Logs, memory, and configuration state can be lost on reboot and are essential to root-cause analysis.",
      },
    ],
    relatedProblems: ["sensor-disagreement-trip", "conveyor-jam-recovery"],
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
  {
    slug: "plc-languages",
    title: "PLC Languages",
    description:
      "Read and choose between Ladder, Function Block Diagram, Sequential Function Chart, Structured Text, and Instruction List.",
    level: "Foundation",
    minutes: 15,
    accent: "emerald",
    lessons: ["iec-languages"],
    badge: "Polyglot",
  },
  {
    slug: "hmi-and-scada",
    title: "HMI & SCADA",
    description:
      "Design operator screens, alarm systems, tag models, historians, and SCADA architectures that hold up under pressure.",
    level: "Intermediate",
    minutes: 47,
    accent: "violet",
    lessons: ["hmi-design-that-works", "alarm-management", "scada-architecture"],
    badge: "Operator Advocate",
  },
  {
    slug: "mes-and-integration",
    title: "MES & Integration",
    description:
      "Connect production to the business with MES workflows, SQL, REST APIs, .NET services, and resilient ERP integration.",
    level: "Intermediate",
    minutes: 17,
    accent: "cyan",
    lessons: ["mes-erp-integration"],
    badge: "Integration Engineer",
  },
  {
    slug: "industrial-networking",
    title: "Industrial Networking",
    description:
      "Compare EtherNet/IP, Modbus TCP, OPC UA, and MQTT, then design segmented, observable plant networks.",
    level: "Intermediate",
    minutes: 16,
    accent: "amber",
    lessons: ["industrial-protocols"],
    badge: "Packet Wrangler",
  },
  {
    slug: "ot-cybersecurity",
    title: "OT Cybersecurity",
    description:
      "Protect availability and safety with Purdue zones, secure remote access, controller hardening, verified backups, and incident response.",
    level: "Advanced",
    minutes: 72,
    accent: "violet",
    lessons: [
      "ot-security-foundations",
      "ot-segmentation-remote-access",
      "plc-hardening-backups",
      "ot-incident-response",
    ],
    badge: "OT Defender",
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
