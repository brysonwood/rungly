import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Rungly home">
      <span className="relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-[9px] border border-accent/30 bg-accent-soft transition group-hover:border-accent/50">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M8 5v22M24 5v22" stroke="rgb(var(--ink) / 0.32)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M8 16h16" stroke="rgb(var(--accent))" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 12.5v7M15 12.5v7" stroke="rgb(var(--accent-dim))" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M19.5 16a2.5 2.5 0 0 1 5 0 2.5 2.5 0 0 1-5 0Z" stroke="rgb(var(--accent))" strokeWidth="1.2" />
        </svg>
      </span>
      {showWordmark ? (
        <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">
          rungly<span className="text-accent">.io</span>
        </span>
      ) : null}
    </Link>
  );
}
