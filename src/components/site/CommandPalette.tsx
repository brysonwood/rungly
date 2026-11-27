"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Boxes,
  CornerDownLeft,
  FlaskConical,
  LayoutDashboard,
  Newspaper,
  Search,
  Swords,
  Trophy,
  User,
  X,
} from "lucide-react";
import { problems } from "@/lib/data/problems";
import { lessons } from "@/lib/data/lessons";
import { scenarios } from "@/lib/data/scenarios";
import { challenges } from "@/lib/data/challenges";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(
    () => [
      { id: "home", label: "Home", group: "Navigate", href: "/", icon: LayoutDashboard },
      { id: "problems", label: "Problem set", group: "Navigate", href: "/problems", icon: Boxes },
      { id: "learn", label: "Learn", group: "Navigate", href: "/learn", icon: BookOpen },
      { id: "scenarios", label: "Scenario labs", group: "Navigate", href: "/scenarios", icon: FlaskConical },
      { id: "automation", label: "Automation overview", group: "Navigate", href: "/automation", icon: Boxes },
      { id: "hmi", label: "HMI designer", group: "Automation", href: "/hmi", icon: LayoutDashboard },
      { id: "scada", label: "SCADA console", group: "Automation", href: "/scada", icon: LayoutDashboard },
      { id: "challenges", label: "Challenges", group: "Navigate", href: "/challenges", icon: Swords },
      { id: "leaderboard", label: "Leaderboard", group: "Navigate", href: "/leaderboard", icon: Trophy },
      { id: "discuss", label: "Discuss", group: "Navigate", href: "/discuss", icon: Newspaper },
      { id: "profile", label: "Your profile", group: "Navigate", href: "/profile", icon: User },
      ...problems.map((problem) => ({
        id: `problem-${problem.slug}`,
        label: problem.title,
        hint: `${problem.difficulty} · ${problem.tags[0]?.name ?? ""}`,
        group: "Problems",
        href: `/problems/${problem.slug}`,
        icon: Boxes,
      })),
      ...lessons.map((lesson) => ({
        id: `lesson-${lesson.slug}`,
        label: lesson.title,
        hint: `${lesson.minutes} min · ${lesson.track}`,
        group: "Learn",
        href: `/learn/${lesson.slug}`,
        icon: BookOpen,
      })),
      ...scenarios.map((scenario) => ({
        id: `scenario-${scenario.slug}`,
        label: scenario.title,
        hint: `${scenario.difficulty} · ${scenario.minutes} min`,
        group: "Scenarios",
        href: `/scenarios/${scenario.slug}`,
        icon: FlaskConical,
      })),
      ...challenges
        .filter((challenge) => challenge.kind === "daily" || challenge.slug === "weekly-07")
        .map((challenge) => ({
          id: `challenge-${challenge.slug}`,
          label: challenge.title,
          hint: challenge.kind === "daily" ? "Daily challenge" : "Weekly contest",
          group: "Compete",
          href: `/challenges/${challenge.slug}`,
          icon: Swords,
        })),
    ],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((item) => `${item.label} ${item.group} ${item.hint ?? ""}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const onOpen = () => setOpen(true);
    window.addEventListener("rungly:command", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("rungly:command", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const go = (item: CommandItem | undefined) => {
    if (!item) return;
    setOpen(false);
    router.push(item.href);
  };

  if (!open) return null;

  const groups = Array.from(new Set(filtered.map((item) => item.group)));

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]">
      <button
        aria-label="Close search"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-lineStrong bg-panel shadow-[0_50px_140px_-30px_rgba(0,0,0,.95)] animate-fade-up">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(filtered.length - 1, value + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(0, value - 1));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(filtered[active]);
              }
            }}
            placeholder="Search problems, lessons, scenarios..."
            className="h-14 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
          <button
            onClick={() => setOpen(false)}
            className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-faint hover:text-ink"
          >
            ESC
          </button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2 scrollbar-thin">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted">
              No results for <span className="text-ink">“{query}”</span>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group} className="mb-2">
                <p className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                  {group}
                </p>
                {filtered
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const index = filtered.indexOf(item);
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => go(item)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition",
                          active === index ? "bg-accent/10 text-ink" : "text-muted hover:bg-white/[0.04]",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4",
                            active === index ? "text-accent-bright" : "text-faint",
                          )}
                        />
                        <span className="min-w-0 flex-1 truncate text-[13px]">{item.label}</span>
                        {item.hint ? (
                          <span className="hidden truncate font-mono text-[10px] text-faint sm:block">
                            {item.hint}
                          </span>
                        ) : null}
                        {active === index ? <CornerDownLeft className="h-3 w-3 text-faint" /> : null}
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[10px] text-faint">
          <span className="font-mono">↑↓ navigate · ↵ open</span>
          <span className="inline-flex items-center gap-1">
            <X className="h-2.5 w-2.5" /> Rungly command
          </span>
        </div>
      </div>
    </div>
  );
}
