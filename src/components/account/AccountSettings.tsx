"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bookmark,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Flame,
  Gauge,
  LogOut,
  Save,
  Settings,
  Shield,
  Trophy,
  UserRound,
} from "lucide-react";
import { useAccountStore, useCurrentAccount, accountToUser, normalizeGradient } from "@/lib/store/account";
import { useProgressStore } from "@/lib/store/progress";
import { getRankedUsers, rankFor, tierForRating, users } from "@/lib/data/users";
import { Avatar } from "@/components/site/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const gradientChoices = [
  "from-purple-300 to-purple-500",
  "from-indigo-300 to-purple-600",
  "from-fuchsia-300 to-purple-500",
  "from-pink-300 to-fuchsia-500",
  "from-purple-300 to-indigo-500",
  "from-blue-300 to-indigo-500",
];

export function AccountSettings() {
  const router = useRouter();
  const { toast } = useToast();
  const account = useCurrentAccount();
  const accounts = useAccountStore((state) => state.accounts);
  const updateProfile = useAccountStore((state) => state.updateProfile);
  const signOut = useAccountStore((state) => state.signOut);
  const submissions = useProgressStore((state) => state.submissions);
  const solved = useProgressStore((state) => state.solved);
  const lessonsCompleted = useProgressStore((state) => state.lessonsCompleted);
  const scenariosCompleted = useProgressStore((state) => state.scenariosCompleted);
  const bookmarks = useProgressStore((state) => state.bookmarks);
  const streak = useProgressStore((state) => state.streak);
  const resetProgress = useProgressStore((state) => state.resetProgress);

  const [form, setForm] = useState({
    name: "",
    email: "",
    headline: "",
    bio: "",
    company: "",
    location: "",
    country: "",
    website: "",
    github: "",
    linkedin: "",
    gradient: gradientChoices[0],
  });

  useEffect(() => {
    if (!account) return;
    setForm({
      name: account.name,
      email: account.email,
      headline: account.headline,
      bio: account.bio,
      company: account.company,
      location: account.location,
      country: account.country,
      website: account.website,
      github: account.github,
      linkedin: account.linkedin,
      gradient: normalizeGradient(account.gradient),
    });
  }, [account]);

  const user = account ? accountToUser(account) : null;
  const tier = user ? tierForRating(user.rating) : null;
  const accepted = submissions.filter((item) => item.verdict === "Accepted").length;
  const totalScans = submissions.reduce((sum, item) => sum + item.totalCases, 0);
  const avgScan = submissions.length
    ? submissions.reduce((sum, item) => sum + item.scanUs, 0) / submissions.length
    : 0;
  const acceptance = submissions.length ? (accepted / submissions.length) * 100 : 0;

  const leaderboard = useMemo(() => {
    const staticUsers = getRankedUsers();
    const dynamic = Object.values(accounts)
      .filter((item) => !users.some((seed) => seed.username === item.username))
      .map(accountToUser);
    return [...staticUsers, ...dynamic].sort((a, b) => b.rating - a.rating);
  }, [accounts]);
  const rank = user ? leaderboard.findIndex((item) => item.username === user.username) + 1 : 0;
  const staticRank = user ? rankFor(user.username) : 0;

  if (!account || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Shield className="mx-auto h-8 w-8 text-faint" />
        <h1 className="mt-4 font-display text-4xl text-ink">No account signed in.</h1>
        <p className="mt-2 text-sm text-muted">Sign in to manage your profile and usage.</p>
        <Link href="/login" className="mt-5 inline-flex text-sm text-accent-bright hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast({ title: "Name is required", tone: "error" });
      return;
    }
    updateProfile(form);
    toast({ title: "Profile updated", description: "Your public profile has been refreshed.", tone: "success" });
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">Account</p>
          <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">Settings & usage</h1>
          <p className="mt-2 text-[12px] text-muted">
            Update your public profile and see how your practice is tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/profile/${user.username}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-[11px] text-muted hover:border-lineStrong hover:text-ink">
            <ExternalLink className="h-3 w-3" /> View public profile
          </Link>
          <Button variant="outline" size="sm" onClick={() => { signOut(); router.push("/login"); }}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Leaderboard", value: rank ? `#${rank}` : "—", hint: `global · ${leaderboard.length} engineers`, icon: Trophy },
          { label: "Rating", value: user.rating, hint: tier?.name ?? "Trainee", icon: Gauge },
          { label: "Solved", value: Object.keys(solved).length, hint: `${accepted} accepted submissions`, icon: CheckCircle2 },
          { label: "Streak", value: `${streak}d`, hint: `${lessonsCompleted.length} lessons · ${Object.keys(scenariosCompleted).length} labs`, icon: Flame },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">{stat.label}</p>
              <stat.icon className="h-3.5 w-3.5 text-accent/70" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{stat.value}</p>
            <p className="mt-0.5 text-[10px] text-faint">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Public profile</p>
              <p className="mt-0.5 text-[10px] text-faint">This is what other engineers see.</p>
            </div>
            <Badge tone="neutral">@{user.username}</Badge>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-surface/60 p-3">
            <Avatar name={form.name || user.name} gradient={form.gradient} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{form.name || "Your name"}</p>
              <p className="truncate text-[11px] text-muted">{form.headline || "Controls engineer"}</p>
              <p className="mt-0.5 truncate font-mono text-[9px] text-faint">
                {form.company || "Company"} · {form.location || "Location"}
              </p>
            </div>
          </div>

          <form onSubmit={save} className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Full name" value={form.name} onChange={(value) => setForm((current) => ({ ...current, name: value }))} />
            <Field label="Email" value={form.email} onChange={(value) => setForm((current) => ({ ...current, email: value }))} type="email" />
            <Field label="Headline" value={form.headline} onChange={(value) => setForm((current) => ({ ...current, headline: value }))} className="sm:col-span-2" />
            <label className="block sm:col-span-2">
              <span className="text-[11px] font-medium text-muted">Bio</span>
              <textarea
                value={form.bio}
                onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))}
                rows={4}
                placeholder="What do you work on? What are you learning?"
                className="mt-1 w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-[12px] leading-relaxed text-ink outline-none placeholder:text-faint/70 focus:border-accent/60"
              />
            </label>
            <Field label="Company" value={form.company} onChange={(value) => setForm((current) => ({ ...current, company: value }))} />
            <Field label="Location" value={form.location} onChange={(value) => setForm((current) => ({ ...current, location: value }))} />
            <Field label="Website" value={form.website} onChange={(value) => setForm((current) => ({ ...current, website: value }))} placeholder="https://" />
            <Field label="GitHub username" value={form.github} onChange={(value) => setForm((current) => ({ ...current, github: value }))} />
            <Field label="LinkedIn username" value={form.linkedin} onChange={(value) => setForm((current) => ({ ...current, linkedin: value }))} className="sm:col-span-2" />

            <div className="sm:col-span-2">
              <span className="text-[11px] font-medium text-muted">Avatar color</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {gradientChoices.map((gradient) => (
                  <button
                    key={gradient}
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, gradient }))}
                    className={cn(
                      "h-8 w-8 rounded-full bg-gradient-to-br transition",
                      gradient,
                      form.gradient === gradient ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : "opacity-75 hover:opacity-100",
                    )}
                    aria-label={`Choose avatar color ${gradient}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-line pt-4 sm:col-span-2">
              <Button type="submit" variant="primary" size="sm">
                <Save className="h-3.5 w-3.5" /> Save profile
              </Button>
            </div>
          </form>
        </Card>

        <aside className="min-w-0 space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Usage</p>
              <Activity className="h-4 w-4 text-accent/70" />
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                { label: "Acceptance rate", value: `${acceptance.toFixed(1)}%`, icon: CheckCircle2 },
                { label: "Submissions", value: submissions.length, icon: Clock3 },
                { label: "Cases executed", value: totalScans, icon: Activity },
                { label: "Average scan", value: `${avgScan.toFixed(1)} µs`, icon: Gauge },
                { label: "Bookmarks", value: bookmarks.length, icon: Bookmark },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-2 text-[11px]">
                  <row.icon className="h-3.5 w-3.5 text-faint" />
                  <span className="text-muted">{row.label}</span>
                  <span className="ml-auto font-mono text-[10px] text-ink">{row.value}</span>
                </div>
              ))}
            </div>
            <Progress value={acceptance} className="mt-4" tone="emerald" />
          </Card>

          <Card className="p-4">
            <p className="text-sm font-semibold text-ink">Rank & tier</p>
            <div className="mt-3 flex items-center justify-between">
              <span className={cn("rounded-full border px-2 py-0.5 font-mono text-[8px]", tier?.chip ?? "")}>{tier?.name}</span>
              <span className="font-mono text-[10px] text-faint">#{rank || staticRank}</span>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">{tier?.description}</p>
            <Link href="/leaderboard" className="mt-2 inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline">
              Open leaderboard <ExternalLink className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="border-rose/20 p-4">
            <p className="text-sm font-semibold text-ink">Local data</p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              This demo stores accounts and progress in this browser. Reset only if you want a clean slate.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-3 w-full"
              onClick={() => {
                resetProgress();
                toast({ title: "Progress reset", description: "Submissions, solved problems, and drafts were cleared.", tone: "success" });
              }}
            >
              Reset progress
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[11px] font-medium text-muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-3 text-[12px] text-ink outline-none placeholder:text-faint/70 focus:border-accent/60"
      />
    </label>
  );
}
