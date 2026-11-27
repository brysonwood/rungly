import Link from "next/link";
import { Github, Linkedin, Twitter } from "lucide-react";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Problem set", href: "/problems" },
      { label: "Learn", href: "/learn" },
      { label: "Scenario labs", href: "/scenarios" },
      { label: "Automation", href: "/automation" },
      { label: "PLC languages", href: "/languages" },
      { label: "MES workbench", href: "/mes" },
      { label: "HMI designer", href: "/hmi" },
      { label: "SCADA console", href: "/scada" },
      { label: "Challenges", href: "/challenges" },
    ],
  },
  {
    title: "Compete",
    links: [
      { label: "Leaderboard", href: "/leaderboard" },
      { label: "Daily scan", href: "/challenges/daily-scan-relay" },
      { label: "Weekly contest", href: "/challenges/weekly-07" },
      { label: "Discuss", href: "/discuss" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Relay logic 101", href: "/learn/relay-logic-foundations" },
      { label: "Timers deep dive", href: "/learn/timers-without-tears" },
      { label: "Scan cycle", href: "/learn/scan-cycle" },
      { label: "Analog signals", href: "/learn/analog-signals" },
    ],
  },
  {
    title: "Rungly",
    links: [
      { label: "Your profile", href: "/profile" },
      { label: "Rungly 75", href: "/learn" },
      { label: "About the project", href: "/discuss" },
      { label: "GitHub", href: "https://github.com/brysonwood" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-24 border-t border-line bg-surface/40">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
      <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-muted">
              The interactive training ground for controls and industrial automation engineers.
              Real scan cycles, real patterns, zero installs.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-line bg-panel px-2 py-1 font-mono text-[10px] text-muted">
                Allen-Bradley Logix
              </span>
              <span className="rounded-md border border-line bg-panel px-2 py-1 font-mono text-[10px] text-muted">
                AutomationDirect
              </span>
              <span className="rounded-md border border-line bg-panel px-2 py-1 font-mono text-[10px] text-faint">
                Siemens S7 · soon
              </span>
            </div>
            <div className="mt-5 flex items-center gap-1.5">
              <a
                href="https://github.com/brysonwood"
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-line p-1.5 text-faint transition hover:text-ink"
                aria-label="GitHub"
              >
                <Github className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-line p-1.5 text-faint transition hover:text-ink"
                aria-label="Twitter"
              >
                <Twitter className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-line p-1.5 text-faint transition hover:text-ink"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                {column.title}
              </h3>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted transition hover:text-ink"
                      {...(link.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-faint">
            © {new Date().getFullYear()} Rungly.io — built by{" "}
            <a href="https://github.com/brysonwood" className="text-muted hover:text-ink">
              Bryson Wood
            </a>
            . Not affiliated with Rockwell Automation.
          </p>
          <p className="font-mono text-[10px] text-faint">
            deterministic 10 ms scan · v0.1.0 · made for controls engineers
          </p>
        </div>
      </div>
    </footer>
  );
}
