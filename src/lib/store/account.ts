"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { getUserByUsername, users, type UserSummary } from "@/lib/data/users";

export interface AccountRecord {
  username: string;
  name: string;
  email: string;
  bio: string;
  headline: string;
  company: string;
  location: string;
  country: string;
  website: string;
  github: string;
  linkedin: string;
  gradient: string;
  joined: string;
}

interface AccountState {
  accounts: Record<string, AccountRecord>;
  currentUsername: string | null;
  signIn: (username: string) => void;
  signUp: (input: { name: string; username: string; email: string; headline?: string; company?: string; location?: string }) => { ok: boolean; error?: string };
  signOut: () => void;
  updateProfile: (patch: Partial<Pick<AccountRecord, "name" | "bio" | "headline" | "company" | "location" | "country" | "website" | "github" | "linkedin" | "email">>) => void;
}

const gradients = [
  "from-purple-300 to-purple-500",
  "from-indigo-300 to-purple-600",
  "from-fuchsia-300 to-purple-500",
  "from-pink-300 to-fuchsia-500",
  "from-purple-300 to-indigo-500",
  "from-blue-300 to-indigo-500",
];

const legacyGradients: Record<string, string> = {
  "from-orange-400 to-rose-500": "from-fuchsia-300 to-purple-500",
  "from-emerald-400 to-teal-600": "from-purple-300 to-purple-500",
  "from-sky-400 to-indigo-600": "from-blue-300 to-indigo-500",
  "from-amber-400 to-orange-600": "from-pink-300 to-fuchsia-500",
  "from-violet-400 to-purple-600": "from-purple-300 to-indigo-500",
  "from-cyan-400 to-blue-600": "from-indigo-300 to-purple-600",
  "from-emerald-400 to-cyan-500": "from-purple-300 to-purple-500",
};

export function normalizeGradient(gradient: string): string {
  return legacyGradients[gradient] ?? gradient;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._-]+/g, "")
    .slice(0, 24);
}

function accountFromUser(user: UserSummary): AccountRecord {
  return {
    username: user.username,
    name: user.name,
    email: `${user.username}@rungly.demo`,
    bio: user.headline,
    headline: user.headline,
    company: user.company,
    location: user.country,
    country: user.country,
    website: "",
    github: user.username === "brysonwood" ? "brysonwood" : "",
    linkedin: "",
    gradient: user.gradient,
    joined: user.joined,
  };
}

function seedAccounts(): Record<string, AccountRecord> {
  const founder = getUserByUsername("brysonwood");
  return founder ? { brysonwood: accountFromUser(founder) } : {};
}

export function accountToUser(account: AccountRecord): UserSummary {
  const seed = getUserByUsername(account.username);
  return {
    username: account.username,
    name: account.name,
    rating: seed?.rating ?? 1200,
    technical: seed?.technical ?? 1200,
    solved: seed?.solved ?? 0,
    streak: seed?.streak ?? 0,
    weeklyDelta: seed?.weeklyDelta ?? 0,
    country: account.country || seed?.country || "🌐",
    gradient: normalizeGradient(account.gradient || seed?.gradient || gradients[0]),
    headline: account.headline || account.bio || "Controls engineer",
    company: account.company || seed?.company || "Independent",
    joined: account.joined || seed?.joined || new Date().toISOString().slice(0, 10),
  };
}

export const useAccountStore = create<AccountState>()(
  persist(
    (set, get) => ({
      accounts: seedAccounts(),
      currentUsername: "brysonwood",
      signIn: (username) => {
        const normalized = username.toLowerCase();
        const existing = get().accounts[normalized];
        if (existing) {
          set({ currentUsername: normalized });
          return;
        }
        const seed = getUserByUsername(normalized);
        if (!seed) return;
        set((state) => ({
          currentUsername: normalized,
          accounts: state.accounts[normalized] ? state.accounts : { ...state.accounts, [normalized]: accountFromUser(seed) },
        }));
      },
      signUp: (input) => {
        const username = slugify(input.username || input.name);
        if (!input.name.trim()) return { ok: false, error: "Please enter your name." };
        if (!username) return { ok: false, error: "Choose a username with letters or numbers." };
        if (username.length < 3) return { ok: false, error: "Usernames need at least 3 characters." };
        if (users.some((user) => user.username === username) || get().accounts[username]) {
          return { ok: false, error: "That username is already taken." };
        }
        const account: AccountRecord = {
          username,
          name: input.name.trim().slice(0, 60),
          email: input.email.trim().slice(0, 120),
          bio: "",
          headline: input.headline?.trim() || "Controls engineer learning in public.",
          company: input.company?.trim() || "",
          location: input.location?.trim() || "",
          country: "🌐",
          website: "",
          github: "",
          linkedin: "",
          gradient: gradients[username.length % gradients.length],
          joined: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({
          accounts: { ...state.accounts, [username]: account },
          currentUsername: username,
        }));
        return { ok: true };
      },
      signOut: () => set({ currentUsername: null }),
      updateProfile: (patch) =>
        set((state) => {
          if (!state.currentUsername) return state;
          const current = state.accounts[state.currentUsername];
          if (!current) return state;
          return {
            accounts: {
              ...state.accounts,
              [state.currentUsername]: { ...current, ...patch },
            },
          };
        }),
    }),
    {
      name: "rungly-account-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ accounts: state.accounts, currentUsername: state.currentUsername }),
    },
  ),
);

export function useCurrentAccount(): AccountRecord | null {
  return useAccountStore((state) => (state.currentUsername ? state.accounts[state.currentUsername] ?? null : null));
}
