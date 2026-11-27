import { cn, initials } from "@/lib/utils";

export function Avatar({
  name,
  gradient = "from-purple-300 to-purple-500",
  size = "md",
  className,
  ring,
}: {
  name: string;
  gradient?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  ring?: boolean;
}) {
  const sizes = {
    xs: "h-6 w-6 text-[9px]",
    sm: "h-8 w-8 text-[10px]",
    md: "h-9 w-9 text-[11px]",
    lg: "h-12 w-12 text-sm",
    xl: "h-20 w-20 text-xl",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-[#171421]",
        gradient,
        sizes[size],
        ring && "ring-2 ring-bg ring-offset-2 ring-offset-accent/30",
        className,
      )}
      title={name}
    >
      {initials(name)}
    </span>
  );
}
