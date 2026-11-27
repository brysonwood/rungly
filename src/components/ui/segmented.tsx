"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "md",
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium transition",
            size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3 text-xs",
            value === option.value
              ? "bg-elevated text-ink shadow-[0_1px_0_rgba(255,255,255,.06)_inset]"
              : "text-muted hover:text-ink",
          )}
          type="button"
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition",
        active
          ? "border-accent/30 bg-accent/10 text-accent-bright"
          : "border-line bg-surface/60 text-muted hover:border-lineStrong hover:text-ink",
      )}
    >
      {children}
      {count !== undefined ? (
        <span className={cn("font-mono text-[10px]", active ? "text-accent-bright/80" : "text-faint")}>
          {count}
        </span>
      ) : null}
    </button>
  );
}
