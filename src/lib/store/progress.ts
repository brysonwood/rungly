"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { LadderRung, TagDefinition } from "@/lib/plc/types";

export type Verdict =
  | "Accepted"
  | "Wrong Answer"
  | "Timing Violation"
  | "Scan Watchdog Timeout"
  | "Runtime Fault"
  | "Compilation Error";

export interface SubmissionRecord {
  id: string;
  problemSlug: string;
  problemTitle: string;
  verdict: Verdict;
  language: "Ladder" | "Structured Text";
  passedCases: number;
  totalCases: number;
  scanUs: number;
  tagCount: number;
  createdAt: string;
}

export interface SolvedRecord {
  at: string;
  language: "Ladder" | "Structured Text";
  scanUs: number;
}

export interface Draft {
  language: "LADDER" | "STRUCTURED_TEXT";
  ladder: LadderRung[];
  stCode: string;
  tags: TagDefinition[];
}

interface ProgressState {
  solved: Record<string, SolvedRecord>;
  submissions: SubmissionRecord[];
  lessonsCompleted: string[];
  scenariosCompleted: Record<string, { at: string; score: number }>;
  bookmarks: string[];
  streak: number;
  lastActiveDate?: string;
  streakFreezes: number;
  drafts: Record<string, Draft>;
  addSubmission: (input: Omit<SubmissionRecord, "id" | "createdAt">) => SubmissionRecord;
  completeLesson: (slug: string) => void;
  completeScenario: (slug: string, score: number) => void;
  toggleBookmark: (slug: string) => void;
  saveDraft: (slug: string, draft: Draft) => void;
  resetProgress: () => void;
}

const SEED_SUBMISSIONS: SubmissionRecord[] = [
  {
    id: "seed-1",
    problemSlug: "seal-in-motor-starter",
    problemTitle: "Seal-In Motor Starter",
    verdict: "Accepted",
    language: "Ladder",
    passedCases: 4,
    totalCases: 4,
    scanUs: 11.2,
    tagCount: 3,
    createdAt: "2026-11-27T09:12:00.000Z",
  },
  {
    id: "seed-2",
    problemSlug: "debounce-noisy-sensor",
    problemTitle: "Debounce a Noisy Sensor",
    verdict: "Accepted",
    language: "Structured Text",
    passedCases: 4,
    totalCases: 4,
    scanUs: 12.4,
    tagCount: 3,
    createdAt: "2026-11-26T18:41:00.000Z",
  },
  {
    id: "seed-3",
    problemSlug: "tank-level-hysteresis",
    problemTitle: "Tank Level Hysteresis",
    verdict: "Accepted",
    language: "Structured Text",
    passedCases: 5,
    totalCases: 5,
    scanUs: 14.1,
    tagCount: 3,
    createdAt: "2026-11-25T14:03:00.000Z",
  },
  {
    id: "seed-4",
    problemSlug: "traffic-light-sequencer",
    problemTitle: "Traffic Light Sequencer",
    verdict: "Wrong Answer",
    language: "Ladder",
    passedCases: 4,
    totalCases: 6,
    scanUs: 18.7,
    tagCount: 6,
    createdAt: "2026-11-24T21:22:00.000Z",
  },
  {
    id: "seed-5",
    problemSlug: "conveyor-jam-recovery",
    problemTitle: "Conveyor Jam Recovery",
    verdict: "Accepted",
    language: "Ladder",
    passedCases: 6,
    totalCases: 6,
    scanUs: 13.8,
    tagCount: 7,
    createdAt: "2026-11-23T11:08:00.000Z",
  },
];

function createSeedState() {
  return {
    solved: {
      "seal-in-motor-starter": { at: "2026-11-27T09:12:00.000Z", language: "Ladder" as const, scanUs: 11.2 },
      "debounce-noisy-sensor": {
        at: "2026-11-26T18:41:00.000Z",
        language: "Structured Text" as const,
        scanUs: 12.4,
      },
      "tank-level-hysteresis": {
        at: "2026-11-25T14:03:00.000Z",
        language: "Structured Text" as const,
        scanUs: 14.1,
      },
      "conveyor-jam-recovery": {
        at: "2026-11-23T11:08:00.000Z",
        language: "Ladder" as const,
        scanUs: 13.8,
      },
    },
    submissions: SEED_SUBMISSIONS,
    lessonsCompleted: ["relay-logic-foundations", "scan-cycle"],
    scenariosCompleted: {},
    bookmarks: ["traffic-light-sequencer", "sensor-disagreement-trip"],
    streak: 4,
    lastActiveDate: "2026-11-27",
    streakFreezes: 1,
    drafts: {},
  };
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayKey(): string {
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return yesterday.toISOString().slice(0, 10);
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...createSeedState(),
      addSubmission: (input) => {
        const record: SubmissionRecord = {
          ...input,
          id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => {
          const next: Partial<ProgressState> = {
            submissions: [record, ...state.submissions].slice(0, 300),
          };
          if (input.verdict === "Accepted") {
            const today = todayKey();
            let streak = state.streak;
            if (state.lastActiveDate !== today) {
              if (state.lastActiveDate === yesterdayKey()) streak += 1;
              else streak = 1;
              next.lastActiveDate = today;
            }
            next.solved = {
              ...state.solved,
              [input.problemSlug]: {
                at: record.createdAt,
                language: input.language,
                scanUs: input.scanUs,
              },
            };
            next.streak = streak;
          }
          return next;
        });
        return record;
      },
      completeLesson: (slug) =>
        set((state) => ({
          lessonsCompleted: state.lessonsCompleted.includes(slug)
            ? state.lessonsCompleted
            : [...state.lessonsCompleted, slug],
        })),
      completeScenario: (slug, score) =>
        set((state) => ({
          scenariosCompleted: {
            ...state.scenariosCompleted,
            [slug]: { at: new Date().toISOString(), score },
          },
        })),
      toggleBookmark: (slug) =>
        set((state) => ({
          bookmarks: state.bookmarks.includes(slug)
            ? state.bookmarks.filter((item) => item !== slug)
            : [...state.bookmarks, slug],
        })),
      saveDraft: (slug, draft) =>
        set((state) => ({
          drafts: { ...state.drafts, [slug]: draft },
        })),
      resetProgress: () =>
        set({
          solved: {},
          submissions: [],
          lessonsCompleted: [],
          scenariosCompleted: {},
          bookmarks: [],
          streak: 0,
          lastActiveDate: undefined,
          streakFreezes: 0,
          drafts: {},
        }),
    }),
    {
      name: "rungly-progress-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        solved: state.solved,
        submissions: state.submissions,
        lessonsCompleted: state.lessonsCompleted,
        scenariosCompleted: state.scenariosCompleted,
        bookmarks: state.bookmarks,
        streak: state.streak,
        lastActiveDate: state.lastActiveDate,
        streakFreezes: state.streakFreezes,
        drafts: state.drafts,
      }),
    },
  ),
);

export function getSolvedCount(): number {
  return Object.keys(useProgressStore.getState().solved).length;
}
