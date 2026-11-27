import { getUserByUsername, type UserSummary } from "./users";

export interface ActivityDay {
  date: string;
  count: number;
  level: number;
}

export interface RatingPoint {
  label: string;
  rating: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  tone: "emerald" | "cyan" | "amber" | "violet" | "rose";
  icon: "zap" | "award" | "flame" | "shield" | "trophy" | "target";
}

export interface RecentSubmission {
  problemSlug: string;
  problemTitle: string;
  status: "Accepted" | "Wrong Answer" | "Runtime Fault";
  language: "Ladder" | "Structured Text";
  timeAgo: string;
  scanUs: number;
}

export interface ProfileData {
  user: UserSummary;
  activity: ActivityDay[];
  ratingHistory: RatingPoint[];
  difficultySolved: { easy: number; medium: number; hard: number; expert: number };
  categoryMastery: { label: string; value: number }[];
  badges: Badge[];
  recentSubmissions: RecentSubmission[];
  contests: number;
  followers: number;
  following: number;
}

const END_DATE = new Date("2026-11-27T00:00:00Z");

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seeded(seed: number): () => number {
  let value = seed || 1;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 4294967296;
  };
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function makeActivity(username: string, streak: number, solved: number): ActivityDay[] {
  const random = seeded(hashString(username));
  const activity: ActivityDay[] = [];
  const days = 365;
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(END_DATE);
    date.setUTCDate(date.getUTCDate() - i);
    const dayOfWeek = date.getUTCDay();
    const recency = 1 - i / days;
    const weekdayFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.55 : 1;
    const chance = Math.min(0.92, 0.08 + recency * 0.5 + solved / 800);
    let count = 0;
    if (random() < chance * weekdayFactor) {
      count = 1 + Math.floor(random() * (2 + Math.round(recency * 4)));
    }
    if (i < streak && random() < 0.9) count = Math.max(1, count);
    const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    activity.push({ date: isoDate(date), count, level });
  }
  return activity;
}

function makeRatingHistory(username: string, rating: number): RatingPoint[] {
  const random = seeded(hashString(`${username}:rating`));
  const points: RatingPoint[] = [];
  let value = Math.max(800, rating - 260 - Math.floor(random() * 80));
  for (let i = 11; i >= 0; i -= 1) {
    const date = new Date(END_DATE);
    date.setUTCDate(date.getUTCDate() - i * 21);
    const step = (rating - value) * 0.35 + (random() - 0.5) * 42;
    value = Math.round(value + step);
    if (i === 0) value = rating;
    points.push({
      label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      rating: value,
    });
  }
  return points;
}

function makeBadges(user: UserSummary): Badge[] {
  const badges: Badge[] = [
    {
      id: "first-scan",
      name: "First Scan",
      description: "Accepted your first problem.",
      tone: "emerald",
      icon: "zap",
    },
    {
      id: "relay-ready",
      name: "Relay Ready",
      description: "Solved a relay-logic problem in Ladder.",
      tone: "cyan",
      icon: "target",
    },
    {
      id: "streak",
      name: `${Math.max(user.streak, 2)}-Day Streak`,
      description: "Solved a Daily Scan on consecutive days.",
      tone: "amber",
      icon: "flame",
    },
  ];
  if (user.rating >= 1400) {
    badges.push({
      id: "technician",
      name: "Technician",
      description: "Crossed 1400 rating.",
      tone: "violet",
      icon: "award",
    });
  }
  if (user.solved >= 100) {
    badges.push({
      id: "century",
      name: "Century Club",
      description: "100 accepted problems.",
      tone: "rose",
      icon: "trophy",
    });
  }
  if (user.username === "brysonwood") {
    badges.push({
      id: "founder",
      name: "Founder's Circuit",
      description: "Built the first version of Rungly.",
      tone: "emerald",
      icon: "shield",
    });
  }
  return badges;
}

const FOUNDER_SUBMISSIONS: RecentSubmission[] = [
  {
    problemSlug: "conveyor-jam-recovery",
    problemTitle: "Conveyor Jam Recovery",
    status: "Accepted",
    language: "Ladder",
    timeAgo: "2 hours ago",
    scanUs: 13.8,
  },
  {
    problemSlug: "debounce-noisy-sensor",
    problemTitle: "Debounce a Noisy Sensor",
    status: "Accepted",
    language: "Structured Text",
    timeAgo: "Yesterday",
    scanUs: 12.4,
  },
  {
    problemSlug: "traffic-light-sequencer",
    problemTitle: "Traffic Light Sequencer",
    status: "Wrong Answer",
    language: "Ladder",
    timeAgo: "2 days ago",
    scanUs: 18.7,
  },
  {
    problemSlug: "seal-in-motor-starter",
    problemTitle: "Seal-In Motor Starter",
    status: "Accepted",
    language: "Ladder",
    timeAgo: "3 days ago",
    scanUs: 11.2,
  },
  {
    problemSlug: "tank-level-hysteresis",
    problemTitle: "Tank Level Hysteresis",
    status: "Accepted",
    language: "Structured Text",
    timeAgo: "4 days ago",
    scanUs: 14.1,
  },
];

export function getProfile(username: string): ProfileData | undefined {
  const user = getUserByUsername(username);
  if (!user) return undefined;
  return buildProfile(user);
}

export function buildProfile(user: UserSummary): ProfileData {
  const random = seeded(hashString(`${user.username}:profile`));
  const isFounder = user.username === "brysonwood";
  const totalSolved = isFounder ? 7 : user.solved;
  const hard = Math.round(totalSolved * (0.12 + random() * 0.05));
  const expert = Math.round(totalSolved * (0.03 + random() * 0.03));
  const medium = Math.round((totalSolved - hard - expert) * 0.42);
  const easy = Math.max(0, totalSolved - medium - hard - expert);

  return {
    user,
    activity: makeActivity(user.username, user.streak, totalSolved),
    ratingHistory: makeRatingHistory(user.username, user.rating),
    difficultySolved: { easy, medium, hard, expert },
    categoryMastery: [
      { label: "Relay logic", value: Math.min(98, 62 + Math.round(random() * 30)) },
      { label: "Timers", value: Math.min(96, 54 + Math.round(random() * 36)) },
      { label: "Sequencing", value: Math.min(94, 41 + Math.round(random() * 38)) },
      { label: "Analog", value: Math.min(92, 38 + Math.round(random() * 40)) },
      { label: "Safety", value: Math.min(90, 30 + Math.round(random() * 42)) },
      { label: "Motion", value: Math.min(88, 24 + Math.round(random() * 44)) },
    ],
    badges: makeBadges(user),
    recentSubmissions: isFounder
      ? FOUNDER_SUBMISSIONS
      : FOUNDER_SUBMISSIONS.slice(0, 3).map((submission) => ({
          ...submission,
          scanUs: Number((10 + random() * 12).toFixed(1)),
        })),
    contests: isFounder ? 2 : Math.max(1, Math.round(user.solved / 18)),
    followers: isFounder ? 128 : Math.round(40 + random() * 900),
    following: isFounder ? 42 : Math.round(10 + random() * 180),
  };
}

export const profileEndDate = END_DATE;
