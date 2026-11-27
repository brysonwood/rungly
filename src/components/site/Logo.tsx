import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Rungly home">
      <span className="relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-[9px] border border-accent/25 bg-[#08120F] shadow-[0_0_20px_-6px_rgba(16,185,129,.5)]">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M8 5v22M24 5v22" stroke="rgba(234,240,248,.55)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M8 16h16" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 12.5v7M15 12.5v7" stroke="#34D399" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M19.5 16a2.5 2.5 0 0 1 5 0 2.5 2.5 0 0 1-5 0Z" stroke="#34D399" strokeWidth="1.2" />
        </svg>
        <span className="absolute inset-0 bg-gradient-to-tr from-accent/10 to-transparent opacity-0 transition group-hover:opacity-100" />
      </span>
      {showWordmark ? (
        <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">
          rungly<span className="text-accent">.io</span>
        </span>
      ) : null}
    </Link>
  );
}
