import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white font-semibold hover:bg-accent-bright dark:bg-accent-dim dark:text-white dark:hover:bg-accent dark:hover:text-[#171421] shadow-sm border border-accent/40",
  secondary:
    "bg-elevated text-ink border border-line hover:border-lineStrong hover:bg-surface",
  ghost: "text-muted hover:text-ink hover:bg-white/[0.06] border border-transparent",
  outline:
    "border border-line text-ink hover:border-lineStrong hover:bg-white/[0.04] bg-transparent",
  danger:
    "border border-rose/25 bg-rose/10 text-rose hover:bg-rose/15 hover:border-rose/40",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[12px] gap-1.5 rounded-md",
  md: "h-10 px-4 text-[13px] gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm gap-2 rounded-lg",
  icon: "h-9 w-9 rounded-lg",
};

const base =
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-45 select-none";

export function buttonStyles(variant: ButtonVariant = "secondary", size: ButtonSize = "md"): string {
  return cn(base, variants[variant], sizes[size]);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ className, variant = "secondary", size = "md", ...props }: ButtonProps) {
  return <button className={cn(buttonStyles(variant, size), className)} {...props} />;
}
