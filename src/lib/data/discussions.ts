export interface DiscussionReply {
  id: string;
  author: string;
  body: string;
  upvotes: number;
  createdAt: string;
}

export interface Discussion {
  id: string;
  title: string;
  body: string;
  author: string;
  problemSlug?: string;
  language: "Ladder" | "Structured Text" | "General";
  tags: string[];
  upvotes: number;
  replies: DiscussionReply[];
  createdAt: string;
  pinned?: boolean;
}

export const discussions: Discussion[] = [
  {
    id: "thread-traffic-overlap",
    title: "Why does my traffic light overlap for exactly one scan?",
    body: `I keep failing the hidden overlap case on **Traffic Light Sequencer** even though my lamps look perfect in the waveform.

The issue was scan order. I was latching Green before unlatching Red in the same transition rung:

\`\`\`text
XIC(T_Red.DN) OTL(Green)
XIC(T_Red.DN) OTU(Red)
\`\`\`

For one scan, both are TRUE. The testbench catches it; my eye never would.

**Fix:** unlatch the old phase first, then latch the new one. And if you are using ST, make the lamp intervals disjoint with comparisons — don't use separate IF blocks that can both fire.`,
    author: "plc_newbie",
    problemSlug: "traffic-light-sequencer",
    language: "Ladder",
    tags: ["scan order", "state machine", "timers"],
    upvotes: 184,
    replies: [
      {
        id: "reply-traffic-1",
        author: "marcus.logix",
        body: "Exactly right. This is the #1 sequencing bug I see in reviews. Write the transition as a single ordered block and add a comment that says 'old phase off first.' The next person will thank you.",
        upvotes: 61,
        createdAt: "2026-11-24",
      },
      {
        id: "reply-traffic-2",
        author: "estop_ella",
        body: "Also: a real intersection needs a hardware conflict monitor. The PLC being correct for one scan is not a safety argument.",
        upvotes: 44,
        createdAt: "2026-11-25",
      },
    ],
    createdAt: "2026-11-23",
    pinned: true,
  },
  {
    id: "thread-jam-reset",
    title: "Is holding Reset through a jam ever acceptable?",
    body: `I have an operator who holds the Reset button while clearing a jam. My logic requires the eye to be clear, so the fault clears the instant the box moves — even if they are still standing in the light curtain.

I added a one-shot so Reset must be **released and pressed again** after the eye clears. Is that over-engineering, or standard practice?

Curious how people handle this on packaging lines.`,
    author: "conveyor_kate",
    problemSlug: "conveyor-jam-recovery",
    language: "General",
    tags: ["safety", "fault handling", "reset"],
    upvotes: 96,
    replies: [
      {
        id: "reply-jam-1",
        author: "rungmaster",
        body: "Not over-engineering. Requiring a fresh reset edge is common. The dangerous version is auto-reset on sensor clear — that is how a machine restarts into a person.",
        upvotes: 38,
        createdAt: "2026-11-22",
      },
      {
        id: "reply-jam-2",
        author: "brysonwood",
        body: "I would also add a physical reset button outside the guarded area and a two-hand or hold-to-run requirement depending on the risk assessment. Logic can only do so much.",
        upvotes: 21,
        createdAt: "2026-11-22",
      },
    ],
    createdAt: "2026-11-21",
  },
  {
    id: "thread-st-vs-ladder",
    title: "When do you choose ST over Ladder in a real project?",
    body: `I am the only person on my team who prefers Structured Text. Everyone else wants Ladder for everything, including a 14-state palletizer sequence.

My rule of thumb: Ladder for I/O and interlocks, ST for math, loops, and state machines. Curious whether that matches what other integrators do, especially for maintenance techs who have to troubleshoot at 2 a.m.

What is your split?`,
    author: "st_sam",
    language: "Structured Text",
    tags: ["structured text", "ladder", "team workflow"],
    upvotes: 143,
    replies: [
      {
        id: "reply-st-1",
        author: "ladder_logic",
        body: "Same split, but I add one rule: if a maintenance tech needs to see it on the HMI, it gets a comment and a matching Ladder view. ST is great until the only person who understands it is on vacation.",
        upvotes: 52,
        createdAt: "2026-11-20",
      },
      {
        id: "reply-st-2",
        author: "ton_tamer",
        body: "Most modern Logix projects use both. CASE statements in ST for sequence steps, Ladder for permissives. The dialect war is mostly a personality conflict.",
        upvotes: 29,
        createdAt: "2026-11-19",
      },
    ],
    createdAt: "2026-11-18",
  },
];

export function getDiscussionById(id: string): Discussion | undefined {
  return discussions.find((thread) => thread.id === id);
}
