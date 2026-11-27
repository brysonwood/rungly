export type Tier =
  | "Trainee"
  | "Technician"
  | "Controls Engineer"
  | "Senior Integrator"
  | "Principal Architect";

export interface UserSummary {
  username: string;
  name: string;
  rating: number;
  technical: number;
  solved: number;
  streak: number;
  weeklyDelta: number;
  country: string;
  gradient: string;
  headline: string;
  company: string;
  joined: string;
  bio?: string;
  location?: string;
  website?: string;
  github?: string;
  linkedin?: string;
}

export interface TierInfo {
  name: Tier;
  min: number;
  max: number;
  color: string;
  chip: string;
  description: string;
}

export const TIERS: TierInfo[] = [
  {
    name: "Trainee",
    min: 0,
    max: 1199,
    color: "#9A94A8",
    chip: "border-slate-400/20 bg-slate-400/10 text-slate-300",
    description: "Building the fundamentals. Every rung counts.",
  },
  {
    name: "Technician",
    min: 1200,
    max: 1499,
    color: "#B8A1E3",
    chip: "border-accent/25 bg-accent/10 text-accent-bright",
    description: "Comfortable with timers, latches, and real I/O.",
  },
  {
    name: "Controls Engineer",
    min: 1500,
    max: 1799,
    color: "#8FA7E8",
    chip: "border-cyan/25 bg-cyan/10 text-cyan",
    description: "Ships sequences and debuggs live machines.",
  },
  {
    name: "Senior Integrator",
    min: 1800,
    max: 2099,
    color: "#C49AD8",
    chip: "border-violet/25 bg-violet/10 text-violet",
    description: "Owns the architecture, the safety case, and the call-out.",
  },
  {
    name: "Principal Architect",
    min: 2100,
    max: 9999,
    color: "#D4A7B5",
    chip: "border-amber/25 bg-amber/10 text-amber",
    description: "Sets the standard for everyone else.",
  },
];

export function tierForRating(rating: number): TierInfo {
  return (
    TIERS.find((tier) => rating >= tier.min && rating <= tier.max) ??
    TIERS[TIERS.length - 1]
  );
}

export function nextTier(rating: number): TierInfo | undefined {
  return TIERS.find((tier) => tier.min > rating);
}

export const users: UserSummary[] = [
  {
    username: "marcus.logix",
    name: "Marcus Chen",
    rating: 2287,
    technical: 2384,
    solved: 412,
    streak: 96,
    weeklyDelta: 34,
    country: "🇺🇸",
    gradient: "from-fuchsia-300 to-pink-500",
    headline: "Lead controls architect. Ex-automotive, now pharma.",
    company: "Northline Automation",
    joined: "2024-02-11",
  },
  {
    username: "servo_sarah",
    name: "Sarah Okafor",
    rating: 2214,
    technical: 2290,
    solved: 388,
    streak: 71,
    weeklyDelta: 28,
    country: "🇬🇧",
    gradient: "from-indigo-300 to-purple-600",
    headline: "Motion control, packaging machines, too much coffee.",
    company: "Kestrel Packaging",
    joined: "2024-03-04",
  },
  {
    username: "rungmaster",
    name: "Diego Alvarez",
    rating: 2140,
    technical: 2201,
    solved: 356,
    streak: 64,
    weeklyDelta: -12,
    country: "🇲🇽",
    gradient: "from-purple-400 to-fuchsia-500",
    headline: "Safety PLCs and SIL-rated nonsense.",
    company: "Sistemas Industriales MX",
    joined: "2024-01-22",
  },
  {
    username: "ladder_logic",
    name: "Priya Raman",
    rating: 1998,
    technical: 2056,
    solved: 301,
    streak: 44,
    weeklyDelta: 22,
    country: "🇮🇳",
    gradient: "from-purple-300 to-fuchsia-500",
    headline: "Food & bev process engineer. Sanitary design enthusiast.",
    company: "Meridian Foods",
    joined: "2024-04-18",
  },
  {
    username: "ton_tamer",
    name: "Henrik Sørensen",
    rating: 1911,
    technical: 1988,
    solved: 278,
    streak: 39,
    weeklyDelta: 9,
    country: "🇩🇰",
    gradient: "from-blue-300 to-indigo-500",
    headline: "Water treatment. Mostly pumps and patience.",
    company: "Nordvand",
    joined: "2024-05-02",
  },
  {
    username: "pid_pete",
    name: "Peter Novak",
    rating: 1864,
    technical: 1922,
    solved: 244,
    streak: 31,
    weeklyDelta: 16,
    country: "🇨🇿",
    gradient: "from-pink-300 to-fuchsia-500",
    headline: "Process control, loop tuning, and loop tuning arguments.",
    company: "Bohemia Chemical",
    joined: "2024-02-27",
  },
  {
    username: "estop_ella",
    name: "Ella Fischer",
    rating: 1802,
    technical: 1877,
    solved: 221,
    streak: 27,
    weeklyDelta: 41,
    country: "🇩🇪",
    gradient: "from-pink-300 to-pink-500",
    headline: "Functional safety engineer. Ask me about PL d.",
    company: "Rheinwerk Automation",
    joined: "2024-06-14",
  },
  {
    username: "scan_time",
    name: "Kofi Mensah",
    rating: 1734,
    technical: 1811,
    solved: 198,
    streak: 18,
    weeklyDelta: 7,
    country: "🇬🇭",
    gradient: "from-purple-300 to-purple-500",
    headline: "Mining automation. Red dust gets everywhere.",
    company: "Ashanti Controls",
    joined: "2024-07-09",
  },
  {
    username: "tank_toni",
    name: "Toni Garza",
    rating: 1650,
    technical: 1702,
    solved: 176,
    streak: 22,
    weeklyDelta: 12,
    country: "🇪🇸",
    gradient: "from-purple-400 to-indigo-600",
    headline: "Wastewater SCADA and very large pumps.",
    company: "Aguas del Sur",
    joined: "2024-03-30",
  },
  {
    username: "st_sam",
    name: "Sam Whitaker",
    rating: 1588,
    technical: 1640,
    solved: 151,
    streak: 14,
    weeklyDelta: -5,
    country: "🇨🇦",
    gradient: "from-indigo-400 to-purple-500",
    headline: "Structured Text maximalist. Ladder for hardware, ST for brains.",
    company: "Maple Ridge Systems",
    joined: "2024-08-19",
  },
  {
    username: "brysonwood",
    name: "Bryson Wood",
    rating: 1462,
    technical: 1518,
    solved: 7,
    streak: 4,
    weeklyDelta: 38,
    country: "🇺🇸",
    gradient: "from-purple-300 to-purple-500",
    headline: "Building Rungly. Controls engineer, product brain.",
    company: "Rungly",
    joined: "2026-01-04",
    bio: "Controls engineer and product builder. I started Rungly because the best way to learn a PLC pattern is to make it fail safely, then fix it. Ladder logic, Structured Text, HMIs, and the occasional 3 a.m. commissioning call.",
    location: "United States",
    website: "https://rungly.io",
    github: "brysonwood",
    linkedin: "brysonwood",
  },
  {
    username: "conveyor_kate",
    name: "Kate Nilsson",
    rating: 1408,
    technical: 1466,
    solved: 118,
    streak: 11,
    weeklyDelta: 6,
    country: "🇸🇪",
    gradient: "from-sky-300 to-indigo-500",
    headline: "Intralogistics and conveyor sorters.",
    company: "Nordlog",
    joined: "2024-09-03",
  },
  {
    username: "io_isaac",
    name: "Isaac Romero",
    rating: 1311,
    technical: 1388,
    solved: 96,
    streak: 8,
    weeklyDelta: 3,
    country: "🇦🇷",
    gradient: "from-purple-300 to-indigo-500",
    headline: "Commissioning engineer. Airports, mostly.",
    company: "Andes Integration",
    joined: "2024-10-12",
  },
  {
    username: "plc_newbie",
    name: "Mina Park",
    rating: 1188,
    technical: 1240,
    solved: 42,
    streak: 6,
    weeklyDelta: 19,
    country: "🇰🇷",
    gradient: "from-fuchsia-300 to-purple-500",
    headline: "Mechatronics student. Learning one rung at a time.",
    company: "KAIST",
    joined: "2025-01-17",
  },
  {
    username: "debug_dana",
    name: "Dana Brooks",
    rating: 1042,
    technical: 1101,
    solved: 28,
    streak: 2,
    weeklyDelta: 11,
    country: "🇦🇺",
    gradient: "from-purple-300 to-purple-500",
    headline: "Maintenance tech moving into controls.",
    company: "Coastal Manufacturing",
    joined: "2025-02-08",
  },
];

export const currentUsername = "brysonwood";

export function getUserByUsername(username: string): UserSummary | undefined {
  return users.find((user) => user.username === username.toLowerCase());
}

export function getRankedUsers(): UserSummary[] {
  return [...users].sort((a, b) => b.rating - a.rating);
}

export function rankFor(username: string): number {
  const index = getRankedUsers().findIndex((user) => user.username === username);
  return index + 1;
}

export const globalStats = {
  engineers: 28419,
  submissions: 1_284_903,
  problems: 8,
  acceptance: 54.3,
  countries: 74,
  averageScanUs: 14.2,
};

export const companies = [
  "Tesla",
  "PepsiCo",
  "Rockwell",
  "Siemens",
  "Amazon Robotics",
  "Nestlé",
  "Ford",
  "Kimberly-Clark",
  "Coca-Cola",
  "Emerson",
  "ABB",
  "Procter & Gamble",
];
