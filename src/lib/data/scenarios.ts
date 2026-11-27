import type { LadderRung } from "../plc/types";
import { ins, rung, tagDef } from "./builders";
import type { Difficulty, PlantKind } from "./problems";

export interface ScenarioObjective {
  id: string;
  label: string;
  detail: string;
}

export interface Scenario {
  slug: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  minutes: number;
  plant: PlantKind;
  summary: string;
  brief: string;
  tags: ReturnType<typeof tagDef>[];
  starter: { LADDER: LadderRung[]; STRUCTURED_TEXT: string };
  solution: LadderRung[];
  objectives: ScenarioObjective[];
  relatedProblems: string[];
  reward: number;
}

const conveyorTags = [
  tagDef("Run_Cmd", "BOOL", "INPUT", { initialValue: true }),
  tagDef("Photo_Eye", "BOOL", "INPUT"),
  tagDef("Reset_PB", "BOOL", "INPUT"),
  tagDef("E_Stop_OK", "BOOL", "INPUT", { initialValue: true }),
  tagDef("Conveyor_Motor", "BOOL", "OUTPUT"),
  tagDef("Alarm_Stack", "BOOL", "OUTPUT"),
  tagDef("Jam_Latched", "BOOL", "LOCAL"),
];

const tankTags = [
  tagDef("Level_Sensor", "REAL", "INPUT", {
    initialValue: 50,
    unit: "%",
    min: 0,
    max: 100,
  }),
  tagDef("Fill_Valve", "BOOL", "OUTPUT"),
  tagDef("Drain_Pump", "BOOL", "OUTPUT"),
];

export const scenarios: Scenario[] = [
  {
    slug: "packaging-jam-recovery",
    title: "Packaging Line Jam Recovery",
    subtitle: "A live conveyor, a sticky photo-eye, and an operator who wants to clear faults by holding Reset.",
    difficulty: "Easy",
    minutes: 12,
    plant: "CONVEYOR",
    summary:
      "Commission a jam latch on a live conveyor. The guided test injects a jam, tries an illegal reset, clears the jam, and expects the line to recover.",
    brief: `## Your job

The conveyor is running. A carton jams under the photo-eye. Your logic must:

1. Stop the belt within **one scan** of the jam.
2. Raise the alarm stack and **latch** it.
3. Ignore Reset while the beam is blocked.
4. Let the operator recover after the jam is physically cleared.

## Guided test sequence

The **Run guided test** button drives the plant through a scripted sequence:

- t = 1.0 s — inject a jam (photo-eye blocked).
- t = 2.5 s — press Reset **while still jammed** (must not clear).
- t = 3.5 s — clear the jam.
- t = 4.0 s — verify the alarm is still latched.
- t = 4.5 s — press Reset again.
- t = 5.0 s — verify recovery and conveyor restart.

You can also drive the plant manually with the buttons on the right. Use the tag monitor to watch the latch.

## Starter logic

The starter mirrors the sensor into the alarm, clears the latch on any reset, and trusts the raw photo-eye in the motor rung. It looks plausible. It will fail the interlock check.`,
    tags: conveyorTags,
    starter: {
      LADDER: [
        rung(
          "sc-jam-r1",
          "Alarm is not latched.",
          ins("sc-jam-n1", "XIC", "Photo_Eye"),
          ins("sc-jam-n2", "OTE", "Alarm_Stack"),
        ),
        rung(
          "sc-jam-r2",
          "Reset ignores the sensor.",
          ins("sc-jam-n3", "XIC", "Reset_PB"),
          ins("sc-jam-n4", "OTU", "Jam_Latched"),
        ),
        rung(
          "sc-jam-r3",
          "Motor trusts the raw eye, not the latch.",
          ins("sc-jam-n5", "XIC", "Run_Cmd"),
          ins("sc-jam-n6", "XIC", "E_Stop_OK"),
          ins("sc-jam-n7", "XIO", "Photo_Eye"),
          ins("sc-jam-n8", "OTE", "Conveyor_Motor"),
        ),
      ],
      STRUCTURED_TEXT: `Alarm_Stack := Photo_Eye;
IF Reset_PB THEN
  Jam_Latched := FALSE;
END_IF;
Conveyor_Motor := Run_Cmd AND E_Stop_OK AND NOT Photo_Eye;`,
    },
    solution: [
      rung(
        "sc-jam-sol-r1",
        "Latch the jam as soon as the photo-eye is blocked.",
        ins("sc-jam-sol-n1", "XIC", "Photo_Eye"),
        ins("sc-jam-sol-n2", "OTL", "Jam_Latched"),
      ),
      rung(
        "sc-jam-sol-r2",
        "Alarm stack follows the latch, not the raw sensor.",
        ins("sc-jam-sol-n3", "XIC", "Jam_Latched"),
        ins("sc-jam-sol-n4", "OTE", "Alarm_Stack"),
      ),
      rung(
        "sc-jam-sol-r3",
        "Reset is interlocked: only clear the latch when the beam is clear.",
        ins("sc-jam-sol-n5", "XIC", "Reset_PB"),
        ins("sc-jam-sol-n6", "XIO", "Photo_Eye"),
        ins("sc-jam-sol-n7", "OTU", "Jam_Latched"),
      ),
      rung(
        "sc-jam-sol-r4",
        "Run only when the line is healthy and no jam is latched.",
        ins("sc-jam-sol-n8", "XIC", "Run_Cmd"),
        ins("sc-jam-sol-n9", "XIC", "E_Stop_OK"),
        ins("sc-jam-sol-n10", "XIO", "Jam_Latched"),
        ins("sc-jam-sol-n11", "OTE", "Conveyor_Motor"),
      ),
    ],
    objectives: [
      {
        id: "trip",
        label: "Stop the belt on a jam",
        detail: "Conveyor_Motor must be FALSE within 100 ms of Photo_Eye going TRUE.",
      },
      {
        id: "latch",
        label: "Latch the alarm",
        detail: "Alarm_Stack must remain TRUE after the photo-eye clears.",
      },
      {
        id: "reset-interlock",
        label: "Block reset while jammed",
        detail: "Pressing Reset while Photo_Eye is TRUE must not clear the alarm.",
      },
      {
        id: "recover",
        label: "Recover cleanly",
        detail: "After the jam clears and Reset is pressed, the alarm clears and the conveyor restarts.",
      },
    ],
    relatedProblems: ["conveyor-jam-recovery", "sensor-disagreement-trip"],
    reward: 75,
  },
  {
    slug: "buffer-tank-control",
    title: "Buffer Tank Control",
    subtitle: "A live tank, a draining process, and a valve that must not chatter.",
    difficulty: "Medium",
    minutes: 15,
    plant: "TANK",
    summary:
      "Keep a live buffer tank between 30% and 70% with hysteresis and overflow protection while a downstream process randomly drains it.",
    brief: `## Your job

The tank starts at 50 %. A downstream process periodically pulls water out. You control the fill valve and the overflow pump.

- Open \`Fill_Valve\` below **30 %**.
- Close \`Fill_Valve\` above **70 %**.
- Hold the valve state between 30 % and 70 %.
- Run \`Drain_Pump\` above **85 %**.

## Guided test sequence

- t = 0–4 s — steady state, level near 50 %.
- t = 4 s — a downstream draw begins, level falls.
- t = 7 s — fill must be open by the time the level crosses 30 %.
- t = 10 s — the draw stops, level recovers.
- t = 12 s — fill must close before 72 %.
- t = 16 s — a second draw tests repeatability.
- t = 22 s — test ends. The tank must never overflow or run dry.

The live plant applies real physics: fill adds 0.9 %/tick, drain removes 1.4 %/tick, and the downstream draw is 0.8 %/tick.

## Watch the chattering

A single-setpoint controller will toggle the valve every scan around 30 %. The run summary counts valve transitions. Keep them low.`,
    tags: tankTags,
    starter: {
      LADDER: [
        rung(
          "sc-tank-r1",
          "Backwards: fills only above 70 %.",
          ins("sc-tank-n1", "GRT", "Level_Sensor", "70"),
          ins("sc-tank-n2", "OTE", "Fill_Valve"),
        ),
        rung(
          "sc-tank-r2",
          "One-shot overflow protection with no hysteresis.",
          ins("sc-tank-n3", "GRT", "Level_Sensor", "92"),
          ins("sc-tank-n4", "OTE", "Drain_Pump"),
        ),
      ],
      STRUCTURED_TEXT: `Fill_Valve := Level_Sensor > 70;
Drain_Pump := Level_Sensor > 92;`,
    },
    solution: [
      rung(
        "sc-tank-sol-r1",
        "Low-level set.",
        ins("sc-tank-sol-n1", "LES", "Level_Sensor", "30"),
        ins("sc-tank-sol-n2", "OTL", "Fill_Valve"),
      ),
      rung(
        "sc-tank-sol-r2",
        "High-level reset. The valve holds between 30 and 70.",
        ins("sc-tank-sol-n3", "GRT", "Level_Sensor", "70"),
        ins("sc-tank-sol-n4", "OTU", "Fill_Valve"),
      ),
      rung(
        "sc-tank-sol-r3",
        "Independent overflow protection.",
        ins("sc-tank-sol-n5", "GRT", "Level_Sensor", "85"),
        ins("sc-tank-sol-n6", "OTE", "Drain_Pump"),
      ),
    ],
    objectives: [
      {
        id: "fill-low",
        label: "Fill below 30 %",
        detail: "Open Fill_Valve when the level drops below 30 %.",
      },
      {
        id: "close-high",
        label: "Close above 70 %",
        detail: "Close Fill_Valve when the level rises above 70 %.",
      },
      {
        id: "no-overflow",
        label: "Never overflow",
        detail: "The tank level must never exceed 95 %.",
      },
      {
        id: "no-dry-run",
        label: "Never run dry",
        detail: "The tank level must never fall below 5 %.",
      },
      {
        id: "stable",
        label: "No valve chatter",
        detail: "Keep fill-valve transitions under 12 across the guided run.",
      },
    ],
    relatedProblems: ["tank-level-hysteresis", "4-20ma-scaling"],
    reward: 125,
  },
];

export function getScenarioBySlug(slug: string): Scenario | undefined {
  return scenarios.find((scenario) => scenario.slug === slug);
}
