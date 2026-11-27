"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function targetTime(kind: "midnight" | "weekly"): number {
  const now = new Date();
  if (kind === "midnight") {
    const next = new Date(now);
    next.setHours(24, 0, 0, 0);
    return next.getTime();
  }
  const next = new Date(now);
  next.setHours(23, 59, 0, 0);
  const day = next.getDay();
  const daysUntilSunday = (7 - day) % 7 || 7;
  next.setDate(next.getDate() + daysUntilSunday);
  return next.getTime();
}

export function Countdown({
  kind = "midnight",
  className,
}: {
  kind?: "midnight" | "weekly";
  className?: string;
}) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, targetTime(kind) - Date.now()));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [kind]);

  if (remaining === null) {
    return (
      <span className={cn("font-mono tabular-nums", className)} suppressHydrationWarning>
        --:--:--
      </span>
    );
  }

  const total = Math.floor(remaining / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const days = Math.floor(hours / 24);

  return (
    <span className={cn("font-mono tabular-nums", className)} suppressHydrationWarning>
      {days > 0 ? `${days}d ` : ""}
      {String(hours % 24).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
      {String(seconds).padStart(2, "0")}
    </span>
  );
}
