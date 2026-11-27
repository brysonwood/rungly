"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Trophy,
} from "lucide-react";
import type { Lesson } from "@/lib/data/lessons";
import { getLessonBySlug, lessons, tracks } from "@/lib/data/lessons";
import { getProblemBySlug } from "@/lib/data/problems";
import { useProgressStore } from "@/lib/store/progress";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Markdown } from "@/components/Markdown";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export function LessonView({ lesson }: { lesson: Lesson }) {
  const completed = useProgressStore((state) => state.lessonsCompleted);
  const completeLesson = useProgressStore((state) => state.completeLesson);
  const { toast } = useToast();
  const [progress, setProgress] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const isComplete = completed.includes(lesson.slug);
  const track = tracks.find((item) => item.title === lesson.track);
  const nextLesson = lesson.next ? getLessonBySlug(lesson.next) : undefined;
  const related = lesson.relatedProblems
    .map((slug) => getProblemBySlug(slug))
    .filter((problem): problem is NonNullable<typeof problem> => Boolean(problem));
  const lessonIndex = lessons.findIndex((item) => item.slug === lesson.slug) + 1;
  const correctCount = lesson.quiz.filter(
    (question, index) => checked[index] && answers[index] === question.answer,
  ).length;
  const allChecked = lesson.quiz.every((_, index) => checked[index]);

  useEffect(() => {
    const onScroll = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(100, (window.scrollY / height) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const markComplete = () => {
    if (isComplete) {
      toast({ title: "Lesson already completed", tone: "info" });
      return;
    }
    completeLesson(lesson.slug);
    toast({
      title: "Lesson completed",
      description: `${lesson.title} · +${Math.round(lesson.minutes * 2)} XP`,
      tone: "success",
    });
  };

  return (
    <div>
      <div className="sticky top-14 z-30 h-0.5 bg-transparent">
        <div className="h-full bg-gradient-to-r from-accent via-cyan to-violet transition-[width]" style={{ width: `${progress}%` }} />
      </div>

      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
        <Link
          href="/learn"
          className="inline-flex items-center gap-1 text-[10px] text-faint transition hover:text-ink"
        >
          <ArrowLeft className="h-3 w-3" /> All lessons
        </Link>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <article className="min-w-0">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-elevated/70 via-panel to-panel p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
              <div className="relative">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald">{lesson.level}</Badge>
                  <Badge tone="outline">
                    <GraduationCap className="h-3 w-3" /> {lesson.track}
                  </Badge>
                  <span className="font-mono text-[9px] text-faint">lesson {lessonIndex} of {lessons.length}</span>
                  {isComplete ? (
                    <Badge tone="emerald" dot>
                      completed
                    </Badge>
                  ) : null}
                </div>
                <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                  {lesson.title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lesson.subtitle}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[9px] text-faint">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3 w-3 text-accent/70" /> {lesson.minutes} min read
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-cyan/70" /> {lesson.sections.length} sections
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <HelpCircle className="h-3 w-3 text-violet/70" /> {lesson.quiz.length} quiz questions
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {lesson.tags.map((tag) => (
                    <span key={tag} className="rounded border border-line bg-surface/60 px-1.5 py-0.5 font-mono text-[8px] text-faint">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-accent/20 bg-accent/[0.04] p-4">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-bright" />
                <div>
                  <p className="text-[11px] font-semibold text-ink">What you&apos;ll walk away with</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{lesson.summary}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-10">
              {lesson.sections.map((section, index) => (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-accent/20 bg-accent/[0.06] font-mono text-[9px] text-accent-bright">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className="text-lg font-semibold tracking-tight text-ink">{section.title}</h2>
                  </div>
                  <Markdown>{section.body}</Markdown>
                </section>
              ))}
            </div>

            {lesson.quiz.length > 0 ? (
              <section id="quiz" className="mt-10 scroll-mt-24 border-t border-line pt-8">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-violet" />
                      <h2 className="text-lg font-semibold text-ink">Quick check</h2>
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      Two questions. No penalty. Just make sure the pattern stuck.
                    </p>
                  </div>
                  {allChecked ? (
                    <Badge tone={correctCount === lesson.quiz.length ? "emerald" : "amber"}>
                      {correctCount}/{lesson.quiz.length} correct
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-4 space-y-3">
                  {lesson.quiz.map((question, questionIndex) => {
                    const isChecked = Boolean(checked[questionIndex]);
                    const selected = answers[questionIndex];
                    return (
                      <div key={questionIndex} className="rounded-xl border border-line bg-panel/60 p-4">
                        <div className="flex items-start gap-2">
                          <span className="font-mono text-[9px] text-faint">Q{questionIndex + 1}</span>
                          <p className="text-[12px] font-medium leading-relaxed text-ink">{question.question}</p>
                        </div>
                        <div className="mt-3 space-y-1.5">
                          {question.options.map((option, optionIndex) => {
                            const isSelected = selected === optionIndex;
                            const isCorrect = question.answer === optionIndex;
                            return (
                              <button
                                key={option}
                                onClick={() =>
                                  setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }))
                                }
                                disabled={isChecked}
                                className={cn(
                                  "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition",
                                  isChecked && isCorrect
                                    ? "border-accent/40 bg-accent/[0.08] text-accent-bright"
                                    : isChecked && isSelected && !isCorrect
                                      ? "border-rose/40 bg-rose/[0.06] text-rose"
                                      : isSelected
                                        ? "border-cyan/30 bg-cyan/[0.05] text-ink"
                                        : "border-line bg-surface/50 text-muted hover:border-lineStrong hover:text-ink",
                                )}
                              >
                                <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[7px]">
                                  {String.fromCharCode(65 + optionIndex)}
                                </span>
                                <span className="flex-1">{option}</span>
                                {isChecked && isCorrect ? <Check className="mt-0.5 h-3 w-3 shrink-0" /> : null}
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <button
                            onClick={() => setChecked((current) => ({ ...current, [questionIndex]: true }))}
                            disabled={selected === undefined || isChecked}
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-[10px] text-muted transition hover:text-ink disabled:opacity-40"
                          >
                            Check answer
                          </button>
                          {isChecked ? (
                            <p className="flex-1 text-[10px] leading-relaxed text-faint">
                              <span className={selected === question.answer ? "text-accent-bright" : "text-rose"}>
                                {selected === question.answer ? "Correct. " : "Not quite. "}
                              </span>
                              {question.explanation}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel/60 p-4">
              {isComplete ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-accent-bright" />
                  <div className="flex-1">
                    <p className="text-[12px] font-semibold text-ink">Lesson complete</p>
                    <p className="mt-0.5 text-[10px] text-faint">Nice. Put it to work in a problem.</p>
                  </div>
                </>
              ) : (
                <>
                  <Trophy className="h-5 w-5 text-amber" />
                  <div className="flex-1">
                    <p className="text-[12px] font-semibold text-ink">Ready to mark this complete?</p>
                    <p className="mt-0.5 text-[10px] text-faint">
                      Completed lessons count toward your track progress.
                    </p>
                  </div>
                  <Button variant="primary" onClick={markComplete}>
                    <Check className="h-3.5 w-3.5" /> Mark complete
                  </Button>
                </>
              )}
            </div>

            {nextLesson ? (
              <Link
                href={`/learn/${nextLesson.slug}`}
                className="group mt-3 flex items-center justify-between rounded-xl border border-line bg-panel/60 p-4 transition hover:border-lineStrong"
              >
                <div>
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Up next</p>
                  <p className="mt-1 text-[12px] font-medium text-ink group-hover:text-accent-bright">
                    {nextLesson.title}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-faint transition group-hover:translate-x-1 group-hover:text-accent-bright" />
              </Link>
            ) : null}
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-3">
              <div className="rounded-xl border border-line bg-panel/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">On this page</p>
                  <span className="font-mono text-[8px] text-faint">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="mt-2" />
                <nav className="mt-3 space-y-0.5">
                  {lesson.sections.map((section, index) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[10px] text-faint transition hover:bg-white/[0.03] hover:text-ink"
                    >
                      <span className="font-mono text-[8px] text-faint/60">{String(index + 1).padStart(2, "0")}</span>
                      <span className="truncate">{section.title}</span>
                    </a>
                  ))}
                  {lesson.quiz.length > 0 ? (
                    <a
                      href="#quiz"
                      className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[10px] text-faint transition hover:bg-white/[0.03] hover:text-ink"
                    >
                      <HelpCircle className="h-2.5 w-2.5" /> Quick check
                    </a>
                  ) : null}
                </nav>
              </div>

              <div className="rounded-xl border border-line bg-panel/70 p-4">
                <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Apply the pattern</p>
                <div className="mt-2 space-y-1.5">
                  {related.map((problem) => (
                    <Link
                      key={problem.slug}
                      href={`/problems/${problem.slug}`}
                      className="group flex items-center gap-2 rounded-lg border border-line bg-surface/40 px-2.5 py-2 transition hover:border-accent/25"
                    >
                      <DifficultyBadge difficulty={problem.difficulty} />
                      <span className="min-w-0 flex-1 truncate text-[10px] text-muted group-hover:text-ink">
                        {problem.title}
                      </span>
                      <ArrowUpRight className="h-3 w-3 text-faint" />
                    </Link>
                  ))}
                </div>
              </div>

              {track ? (
                <div className="rounded-xl border border-line bg-panel/70 p-4">
                  <p className="font-mono text-[8px] uppercase tracking-wider text-faint">Track</p>
                  <p className="mt-1 text-[12px] font-medium text-ink">{track.title}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">{track.description}</p>
                  <Link href="/learn" className="mt-2 inline-flex items-center gap-1 text-[10px] text-accent-bright hover:underline">
                    All tracks <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : null}

              <Button
                variant={isComplete ? "secondary" : "primary"}
                className="w-full"
                onClick={markComplete}
                disabled={isComplete}
              >
                {isComplete ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" /> Mark lesson complete
                  </>
                )}
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
