import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "emerald"
  | "cyan"
  | "amber"
  | "rose"
  | "violet"
  | "outline";

const tones: Record<BadgeTone, string> = {
  neutral: "border-line bg-white/[0.03] text-muted",
  emerald: "border-accent/25 bg-accent/10 text-accent-bright",
  cyan: "border-cyan/25 bg-cyan/10 text-cyan",
  amber: "border-amber/25 bg-amber/10 text-amber",
  rose: "border-rose/25 bg-rose/10 text-rose",
  violet: "border-violet/25 bg-violet/10 text-violet",
  outline: "border-lineStrong bg-transparent text-muted",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5",
        tones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export const difficultyTone: Record<string, BadgeTone> = {
  Easy: "emerald",
  Medium: "amber",
  Hard: "rose",
  Expert: "violet",
};

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return (
    <Badge tone={difficultyTone[difficulty] ?? "neutral"} dot>
      {difficulty}
    </Badge>
  );
}
