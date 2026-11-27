import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
  barClassName,
  tone = "emerald",
}: {
  value: number;
  className?: string;
  barClassName?: string;
  tone?: "emerald" | "cyan" | "amber" | "violet" | "rose";
}) {
  const colors = {
    emerald: "bg-gradient-to-r from-accent-dim via-accent to-accent-bright",
    cyan: "bg-gradient-to-r from-cyan/70 to-cyan",
    amber: "bg-gradient-to-r from-amber/70 to-amber",
    violet: "bg-gradient-to-r from-violet/70 to-violet",
    rose: "bg-gradient-to-r from-rose/70 to-rose",
  };
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", colors[tone], barClassName)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 64,
  stroke = 6,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C60B2" />
            <stop offset="100%" stopColor="#B8A1E3" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
