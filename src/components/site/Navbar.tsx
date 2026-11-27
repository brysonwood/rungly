"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  Flame,
  Github,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { ThemeToggle } from "./ThemeToggle";
import { Button, buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useProgressStore } from "@/lib/store/progress";
import { useAccountStore, useCurrentAccount, accountToUser } from "@/lib/store/account";
import { useMounted } from "@/lib/hooks/use-mounted";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/problems", label: "Problems" },
  { href: "/learn", label: "Learn" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/challenges", label: "Challenges" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/automation", label: "Automation" },
  { href: "/discuss", label: "Discuss" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const streak = useProgressStore((state) => state.streak);
  const resetProgress = useProgressStore((state) => state.resetProgress);
  const account = useCurrentAccount();
  const signOut = useAccountStore((state) => state.signOut);
  const { toast } = useToast();
  const user = account ? accountToUser(account) : null;

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line/80 bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <Logo />
          <nav className="ml-2 hidden items-center gap-0.5 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition",
                  isActive(item.href)
                    ? "text-ink"
                    : "text-muted hover:bg-surface hover:text-ink",
                )}
              >
                {item.label}
                {isActive(item.href) ? (
                  <span className="absolute inset-x-3 -bottom-[11px] h-px bg-gradient-to-r from-transparent via-accent to-transparent" />
                ) : null}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => window.dispatchEvent(new Event("rungly:command"))}
              className="hidden h-8 items-center gap-2 rounded-lg border border-line bg-surface/80 px-2.5 text-[11px] text-faint transition hover:border-lineStrong hover:text-muted xl:flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search</span>
              <span className="rounded border border-line px-1 font-mono text-[9px]">⌘K</span>
            </button>

            <Link
              href="/challenges/daily-scan-relay"
              className="hidden h-8 items-center gap-1.5 rounded-lg border border-amber/20 bg-amber/[0.06] px-2.5 text-[11px] font-medium text-amber transition hover:bg-amber/10 sm:flex"
            >
              <Flame className="h-3.5 w-3.5" />
              {mounted ? `${streak} day streak` : "Daily scan"}
            </Link>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((value) => !value)}
                  className="flex items-center gap-1.5 rounded-full border border-line bg-panel p-0.5 pr-1.5 transition hover:border-lineStrong"
                  aria-label="Account menu"
                >
                  <Avatar name={user.name} gradient={user.gradient} size="sm" />
                  <ChevronDown className={cn("h-3 w-3 text-faint transition", menuOpen && "rotate-180")} />
                </button>
                {menuOpen ? (
                  <div className="absolute right-0 top-11 w-64 overflow-hidden rounded-xl border border-line bg-panel shadow-lift animate-fade-up">
                    <div className="flex items-center gap-3 border-b border-line px-3.5 py-3">
                      <Avatar name={user.name} gradient={user.gradient} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                        <p className="truncate font-mono text-[10px] text-faint">@{user.username}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link href="/profile" className={menuItemClass}>
                        <User className="h-3.5 w-3.5" /> Profile
                      </Link>
                      <Link href="/account" className={menuItemClass}>
                        <Settings className="h-3.5 w-3.5" /> Account settings
                      </Link>
                      <Link href="/problems?bookmarked=1" className={menuItemClass}>
                        <Bookmark className="h-3.5 w-3.5" /> Saved problems
                      </Link>
                      <a
                        href="https://github.com/brysonwood/rungly"
                        target="_blank"
                        rel="noreferrer"
                        className={menuItemClass}
                      >
                        <Github className="h-3.5 w-3.5" /> GitHub
                      </a>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          setResetOpen(true);
                        }}
                        className={cn(menuItemClass, "w-full text-left text-rose/80 hover:text-rose")}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset demo progress
                      </button>
                      <button
                        onClick={() => {
                          signOut();
                          setMenuOpen(false);
                          toast({ title: "Signed out", description: "Your progress stays in this browser.", tone: "info" });
                        }}
                        className={cn(menuItemClass, "w-full text-left")}
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign out
                      </button>
                    </div>
                    <div className="border-t border-line bg-surface/60 px-3.5 py-2 text-[10px] text-faint">
                      Local demo account · data stays in your browser
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link href="/login" className="hidden h-8 items-center rounded-md px-2.5 text-[11px] font-medium text-muted transition hover:text-ink sm:flex">
                  Sign in
                </Link>
                <Link href="/signup" className={cn(buttonStyles("primary", "sm"), "h-8")}>
                  Get started
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen((value) => !value)}
              className={cn(buttonStyles("ghost", "icon"), "lg:hidden")}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-x-0 top-14 z-40 border-b border-line bg-bg/98 p-4 backdrop-blur-xl lg:hidden">
          <button
            onClick={() => window.dispatchEvent(new Event("rungly:command"))}
            className="mb-3 flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs text-faint"
          >
            <Search className="h-4 w-4" /> Search Rungly <span className="ml-auto font-mono">⌘K</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm",
                  isActive(item.href)
                    ? "bg-accent/10 text-accent-bright"
                    : "text-muted hover:bg-surface hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link href={user ? "/profile" : "/login"} className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-surface">
              {user ? "Profile" : "Sign in"}
            </Link>
            <Link href={user ? "/account" : "/signup"} className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-surface">
              {user ? "Account settings" : "Create account"}
            </Link>
            <Link
              href="/challenges/daily-scan-relay"
              className="rounded-lg px-3 py-2.5 text-sm text-amber hover:bg-amber/5"
            >
              Daily scan
            </Link>
          </div>
        </div>
      ) : null}

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo progress?"
        description="This clears solved problems, submissions, lesson progress, scenarios, bookmarks, and drafts stored in this browser."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetProgress();
                setResetOpen(false);
                toast({ title: "Demo progress reset", description: "You are starting from a clean slate.", tone: "success" });
              }}
            >
              Reset everything
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted">
          This does not affect any server account. It only removes the local demo data for{" "}
          <span className="text-ink">{user?.name ?? "your account"}</span>.
        </p>
      </Modal>
    </>
  );
}

const menuItemClass =
  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] text-muted transition hover:bg-white/[0.05] hover:text-ink";
