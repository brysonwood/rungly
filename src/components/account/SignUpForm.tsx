"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useAccountStore } from "@/lib/store/account";
import { useProgressStore } from "@/lib/store/progress";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fields = [
  { key: "name", label: "Full name", placeholder: "Alex Morgan", required: true },
  { key: "username", label: "Username", placeholder: "alex.morgan", required: true },
  { key: "email", label: "Email", placeholder: "alex@plant.com", required: true },
  { key: "headline", label: "Headline", placeholder: "Controls engineer · packaging", required: false },
  { key: "company", label: "Company", placeholder: "Northline Automation", required: false },
  { key: "location", label: "Location", placeholder: "Ohio, United States", required: false },
] as const;

type FieldKey = (typeof fields)[number]["key"];

export function SignUpForm() {
  const router = useRouter();
  const signUp = useAccountStore((state) => state.signUp);
  const [values, setValues] = useState<Record<FieldKey, string>>({
    name: "",
    username: "",
    email: "",
    headline: "",
    company: "",
    location: "",
  });
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = signUp(values);
    if (!result.ok) {
      setError(result.error ?? "Could not create the account.");
      return;
    }
    useProgressStore.getState().resetProgress();
    router.push("/profile");
  };

  return (
    <div className="mx-auto grid max-w-[1080px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_460px] lg:items-center lg:py-20">
      <div className="max-w-lg">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Create account</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl">
          Build a profile worth showing.
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Rungly profiles are portfolios for controls engineers. Your accepted logic, hardware
          diagnostics, scan times, scenario scores, and contest history all live in one place.
        </p>
        <div className="mt-7 space-y-2.5 border-t border-line pt-5 text-[12px] text-muted">
          {[
            "Public profile with bio, title, company, and links",
            "Rating and leaderboard position from contests",
            "Verified submissions with scan-time benchmarks",
            "Account settings and profile editing any time",
          ].map((item) => (
            <p key={item} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              {item}
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-panel p-5 shadow-card sm:p-6">
        <h2 className="text-sm font-semibold text-ink">Your account</h2>
        <p className="mt-1 text-[10px] text-faint">
          Stored locally in this browser. No server account is created in the demo.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          {fields.map((field) => (
            <label key={field.key} className="block">
              <span className="text-[11px] font-medium text-muted">{field.label}</span>
              <input
                value={values[field.key]}
                onChange={(event) => {
                  setValues((current) => ({ ...current, [field.key]: event.target.value }));
                  setError("");
                }}
                placeholder={field.placeholder}
                required={field.required}
                className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-[12px] text-ink outline-none placeholder:text-faint/70 focus:border-accent/60"
              />
            </label>
          ))}
          {error ? <p className="text-[11px] text-rose">{error}</p> : null}
          <button type="submit" className={cn(buttonStyles("primary", "md"), "w-full")}>
            Create account <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
        <p className="mt-5 border-t border-line pt-4 text-center text-[11px] text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent-bright hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
