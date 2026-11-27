import Link from "next/link";
import { ArrowLeft, CircuitBoard, Search } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-accent/[0.055] blur-3xl" />
      <div className="relative mx-auto flex min-h-[68vh] max-w-2xl flex-col items-center justify-center px-5 py-20 text-center">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-faint">
          <span className="h-px w-8 bg-line" />
          fault code 404
          <span className="h-px w-8 bg-line" />
        </div>
        <div className="mt-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-panel/80 shadow-card">
          <CircuitBoard className="h-7 w-7 text-accent" />
        </div>
        <h1 className="mt-6 text-4xl font-semibold tracking-[-0.04em] text-ink sm:text-5xl">
          Rung not found.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          The address resolved, but there is no logic behind it. Check the path or jump back to a
          known-good scan.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <Link href="/" className={buttonStyles("primary", "md")}>
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <Link href="/problems" className={buttonStyles("outline", "md")}>
            <Search className="h-4 w-4" /> Browse problems
          </Link>
        </div>
        <p className="mt-8 font-mono text-[9px] text-faint">
          Rungly · deterministic 10 ms scan · error 0x0194
        </p>
      </div>
    </div>
  );
}
