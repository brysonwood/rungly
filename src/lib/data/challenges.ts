export interface ContestStanding {
  rank: number;
  username: string;
  name: string;
  score: number;
  penalty: string;
  delta: number;
}

export interface Challenge {
  slug: string;
  kind: "daily" | "weekly";
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  cadence: string;
  duration: string;
  problemSlugs: string[];
  participants: number;
  reward: string;
  rules: string[];
  standings: ContestStanding[];
  featured?: boolean;
}

export const challenges: Challenge[] = [
  {
    slug: "daily-scan-relay",
    kind: "daily",
    title: "Daily Scan: Relay Marathon",
    subtitle: "One problem. Twenty-four hours. Keep the streak alive.",
    summary:
      "Today's Daily Scan is the seal-in motor starter — the pattern that starts every controls career. Solve it before midnight to extend your Daily Scan streak.",
    description: `## Today's challenge

The **Seal-In Motor Starter** is the first circuit every controls engineer learns, and the one interviewers still use to separate people who understand feedback from people who memorize rungs.

Solve it in Ladder or Structured Text. Both count.

## Streak rules

- One accepted submission per calendar day extends your streak.
- A wrong answer does not break the streak — you can retry.
- Streak freezes are earned every 7 days of activity.

## Why this one?

If you cannot explain *why* the holding contact is the output tag, the rest of sequencing will be a struggle. Slow down. Draw the circuit. Then type it.`,
    cadence: "Resets every day at midnight",
    duration: "24 hours",
    problemSlugs: ["seal-in-motor-starter"],
    participants: 3184,
    reward: "+15 rating · Daily streak",
    rules: [
      "One featured problem per day.",
      "Ladder and Structured Text are both accepted.",
      "Accepted means every visible and hidden test passes.",
      "Your best scan time and tag count are recorded.",
    ],
    standings: [
      { rank: 1, username: "servo_sarah", name: "Sarah Okafor", score: 10, penalty: "02:14", delta: 15 },
      { rank: 2, username: "tank_toni", name: "Toni Garza", score: 10, penalty: "03:48", delta: 14 },
      { rank: 3, username: "plc_newbie", name: "Mina Park", score: 10, penalty: "04:02", delta: 13 },
      { rank: 4, username: "io_isaac", name: "Isaac Romero", score: 10, penalty: "05:31", delta: 12 },
      { rank: 5, username: "debug_dana", name: "Dana Brooks", score: 10, penalty: "07:16", delta: 11 },
    ],
    featured: true,
  },
  {
    slug: "weekly-07",
    kind: "weekly",
    title: "Weekly Contest 07",
    subtitle: "Four problems. Ninety minutes. One live leaderboard.",
    summary:
      "A 90-minute rated contest spanning relay logic, timers, analog control, and a commissioning-nightmare safety problem.",
    description: `## Contest format

Four problems, 90 minutes, weighted scoring:

| Problem | Difficulty | Points |
| --- | --- | --- |
| Seal-In Motor Starter | Easy | 10 |
| Debounce a Noisy Sensor | Medium | 25 |
| Tank Level Hysteresis | Medium | 25 |
| Sensor Disagreement Trip | Expert | 80 |

Your score is the sum of points for accepted submissions. Ties break by total penalty time (time from contest start to acceptance).

## Rated

This contest is **rated**. Glicko-2 rating changes are applied when the contest closes. Provisional ratings (&lt; 10 contests) move faster.

## Anti-cheat

Submissions are replayed server-side against hidden testbenches. Sharing a working program during a live contest results in disqualification.

## Recommended warm-up

If you have not solved a timer problem in Ladder before, run through **Timers Without Tears** in Learn. It takes 16 minutes and will save you more than that in the contest.`,
    cadence: "Weekly · Saturdays 18:00 UTC",
    duration: "90 minutes",
    problemSlugs: [
      "seal-in-motor-starter",
      "debounce-noisy-sensor",
      "tank-level-hysteresis",
      "sensor-disagreement-trip",
    ],
    participants: 642,
    reward: "+120 rating · Contest badge",
    rules: [
      "90 minutes from your start time.",
      "4 problems, weighted points, penalty time breaks ties.",
      "Rated for all participants with a verified account.",
      "Hidden tests replay server-side after the contest.",
      "No sharing solutions until the contest closes.",
    ],
    standings: [
      { rank: 1, username: "marcus.logix", name: "Marcus Chen", score: 140, penalty: "42:18", delta: 28 },
      { rank: 2, username: "servo_sarah", name: "Sarah Okafor", score: 140, penalty: "48:02", delta: 24 },
      { rank: 3, username: "rungmaster", name: "Diego Alvarez", score: 115, penalty: "51:44", delta: 19 },
      { rank: 4, username: "estop_ella", name: "Ella Fischer", score: 115, penalty: "63:10", delta: 16 },
      { rank: 5, username: "ladder_logic", name: "Priya Raman", score: 60, penalty: "38:27", delta: 13 },
      { rank: 6, username: "pid_pete", name: "Peter Novak", score: 60, penalty: "45:01", delta: 10 },
      { rank: 7, username: "brysonwood", name: "Bryson Wood", score: 35, penalty: "29:55", delta: 38 },
      { rank: 8, username: "st_sam", name: "Sam Whitaker", score: 35, penalty: "47:32", delta: 5 },
    ],
    featured: true,
  },
  {
    slug: "weekly-06",
    kind: "weekly",
    title: "Weekly Contest 06",
    subtitle: "Analog scaling and a traffic light under pressure.",
    summary:
      "The previous contest: 4–20 mA scaling, tank hysteresis, a debounce filter, and a full traffic sequencer.",
    description: `## Final standings

Weekly Contest 06 is complete. The traffic light sequencer had the lowest acceptance rate of the season at 26.8% — most submissions overlapped yellow and red for one scan during the phase handoff.

## Problems

- 4–20 mA Scaling (Easy)
- Tank Level Hysteresis (Medium)
- Debounce a Noisy Sensor (Medium)
- Traffic Light Sequencer (Hard)

## Winner's note

Marcus Chen solved all four in 51 minutes using Structured Text for the sequencer and Ladder for everything else. His write-up is in the discussion board.`,
    cadence: "Weekly · Closed",
    duration: "90 minutes",
    problemSlugs: [
      "4-20ma-scaling",
      "tank-level-hysteresis",
      "debounce-noisy-sensor",
      "traffic-light-sequencer",
    ],
    participants: 588,
    reward: "Contest complete",
    rules: [
      "This contest is closed.",
      "Solutions are now visible on each problem.",
      "Rating changes have been applied.",
    ],
    standings: [
      { rank: 1, username: "marcus.logix", name: "Marcus Chen", score: 125, penalty: "51:20", delta: 22 },
      { rank: 2, username: "rungmaster", name: "Diego Alvarez", score: 125, penalty: "58:04", delta: 18 },
      { rank: 3, username: "servo_sarah", name: "Sarah Okafor", score: 100, penalty: "44:12", delta: 15 },
      { rank: 4, username: "ton_tamer", name: "Henrik Sørensen", score: 75, penalty: "61:39", delta: 11 },
      { rank: 5, username: "scan_time", name: "Kofi Mensah", score: 50, penalty: "52:21", delta: 8 },
    ],
  },
  {
    slug: "commissioning-cup",
    kind: "weekly",
    title: "The Commissioning Cup",
    subtitle: "A two-hour team event built from real plant failures.",
    summary:
      "Coming soon: six problems drawn from actual commissioning logs, including a sensor that only failed at 3 a.m.",
    description: `## Coming soon

The Commissioning Cup is a team event (up to 3 engineers) built from anonymized real-world commissioning incidents.

- One shared workspace per team.
- Live plant simulation for every problem.
- 120 minutes.
- Team rating is the average of member ratings.

Registration opens two weeks before the event.`,
    cadence: "Special event · Coming soon",
    duration: "120 minutes",
    problemSlugs: [],
    participants: 0,
    reward: "Team badge · Hall of Fame",
    rules: [
      "Teams of 1–3 engineers.",
      "One submission stream per team.",
      "All problems include hidden fault-injection cases.",
    ],
    standings: [],
  },
  {
    slug: "weekly-05",
    kind: "weekly",
    title: "Weekly Contest 05",
    subtitle: "State machines, jams, and a safety trip.",
    summary:
      "A past contest built around sequencing: a batch state machine, a conveyor recovery interlock, and a redundant-sensor trip.",
    description: `## Final standings

Weekly Contest 05 focused on stateful logic. The batch mixer state machine separated the field: most submissions filled and mixed correctly but failed to handle a stop command mid-drain.

## Problems

- Batch Mixer State Machine (Hard)
- Conveyor Jam Recovery (Medium)
- Seal-In Motor Starter (Easy)
- Sensor Disagreement Trip (Expert)

## Takeaway

State machines need an explicit idle state, explicit fault state, and a defined response to Stop in every state. If you can only describe the happy path, you have not finished the design.`,
    cadence: "Weekly · Closed",
    duration: "90 minutes",
    problemSlugs: [
      "batch-mixer-state-machine",
      "conveyor-jam-recovery",
      "seal-in-motor-starter",
      "sensor-disagreement-trip",
    ],
    participants: 531,
    reward: "Contest complete",
    rules: ["This contest is closed.", "Solutions are now visible.", "Rating changes have been applied."],
    standings: [
      { rank: 1, username: "marcus.logix", name: "Marcus Chen", score: 155, penalty: "48:12", delta: 25 },
      { rank: 2, username: "ladder_logic", name: "Priya Raman", score: 145, penalty: "56:40", delta: 21 },
      { rank: 3, username: "estop_ella", name: "Ella Fischer", score: 135, penalty: "62:08", delta: 18 },
      { rank: 4, username: "st_sam", name: "Sam Whitaker", score: 95, penalty: "50:17", delta: 12 },
      { rank: 5, username: "pid_pete", name: "Peter Novak", score: 70, penalty: "58:55", delta: 8 },
    ],
  },
  {
    slug: "weekly-04",
    kind: "weekly",
    title: "Weekly Contest 04",
    subtitle: "Analog signals and noisy field devices.",
    summary:
      "The first analog-focused contest: 4–20 mA scaling, tank hysteresis, a noisy photo-eye, and a safety trip.",
    description: `## Final standings

Weekly Contest 04 introduced analog scaling. The most common failure was a negative raw input skipping the scale block because the enable contact was missing.

## Problems

- 4–20 mA Scaling (Easy)
- Tank Level Hysteresis (Medium)
- Debounce a Noisy Sensor (Medium)
- Sensor Disagreement Trip (Expert)

## Takeaway

Analog code must handle the full raw range, including negative values, wire breaks, and out-of-range transmitters. The PLC should fail to a known safe state, not a random scaled number.`,
    cadence: "Weekly · Closed",
    duration: "90 minutes",
    problemSlugs: [
      "4-20ma-scaling",
      "tank-level-hysteresis",
      "debounce-noisy-sensor",
      "sensor-disagreement-trip",
    ],
    participants: 476,
    reward: "Contest complete",
    rules: ["This contest is closed.", "Solutions are now visible.", "Rating changes have been applied."],
    standings: [
      { rank: 1, username: "servo_sarah", name: "Sarah Okafor", score: 145, penalty: "44:36", delta: 24 },
      { rank: 2, username: "tank_toni", name: "Toni Garza", score: 135, penalty: "52:10", delta: 20 },
      { rank: 3, username: "ton_tamer", name: "Henrik Sørensen", score: 115, penalty: "57:48", delta: 16 },
      { rank: 4, username: "io_isaac", name: "Isaac Romero", score: 80, penalty: "61:03", delta: 11 },
      { rank: 5, username: "plc_newbie", name: "Mina Park", score: 65, penalty: "66:29", delta: 9 },
    ],
  },
];

export function getChallengeBySlug(slug: string): Challenge | undefined {
  return challenges.find((challenge) => challenge.slug === slug);
}

export const dailyChallenge = challenges.find((challenge) => challenge.kind === "daily")!;
export const activeWeekly = challenges.find((challenge) => challenge.slug === "weekly-07")!;
