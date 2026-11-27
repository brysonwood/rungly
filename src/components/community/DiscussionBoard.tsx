"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Code2,
  Flame,
  MessageSquare,
  PenLine,
  Pin,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { discussions as seedThreads, type Discussion, type DiscussionReply } from "@/lib/data/discussions";
import { getProblemBySlug } from "@/lib/data/problems";
import { getUserByUsername, users } from "@/lib/data/users";
import { Avatar } from "@/components/site/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Markdown } from "@/components/Markdown";
import { useToast } from "@/components/ui/toast";
import { cn, relativeTime } from "@/lib/utils";

type Filter = "all" | "Ladder" | "Structured Text" | "General";

function excerpt(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*#>_~]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function DiscussionBoard() {
  const [threads, setThreads] = useState<Discussion[]>(seedThreads);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newLanguage, setNewLanguage] = useState<Discussion["language"]>("General");
  const { toast } = useToast();

  const selected = threads.find((thread) => thread.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads
      .filter((thread) => filter === "all" || thread.language === filter)
      .filter(
        (thread) =>
          !q ||
          thread.title.toLowerCase().includes(q) ||
          thread.body.toLowerCase().includes(q) ||
          thread.tags.some((tag) => tag.toLowerCase().includes(q)),
      )
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.upvotes - a.upvotes);
  }, [threads, filter, query]);

  const upvote = (id: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id ? { ...thread, upvotes: thread.upvotes + 1 } : thread,
      ),
    );
  };

  const postReply = () => {
    if (!selected || !reply.trim()) return;
    const newReply: DiscussionReply = {
      id: `reply_${Date.now()}`,
      author: "brysonwood",
      body: reply.trim(),
      upvotes: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setThreads((current) =>
      current.map((thread) =>
        thread.id === selected.id ? { ...thread, replies: [...thread.replies, newReply] } : thread,
      ),
    );
    setReply("");
    toast({ title: "Reply posted", tone: "success" });
  };

  const createThread = () => {
    if (!newTitle.trim() || !newBody.trim()) return;
    const thread: Discussion = {
      id: `thread_${Date.now()}`,
      title: newTitle.trim(),
      body: newBody.trim(),
      author: "brysonwood",
      language: newLanguage,
      tags: ["community", "question"],
      upvotes: 0,
      replies: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setThreads((current) => [thread, ...current]);
    setComposeOpen(false);
    setNewTitle("");
    setNewBody("");
    setNewLanguage("General");
    toast({ title: "Thread posted", description: "The community can reply immediately.", tone: "success" });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-bright">
            Discuss
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            The shift-change board.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Ask about a rung, argue about ST vs Ladder, share a commissioning story. Real patterns
            from real machines — not certification trivia.
          </p>
        </div>
        <Button variant="primary" onClick={() => setComposeOpen(true)}>
          <PenLine className="h-4 w-4" /> New thread
        </Button>
      </div>

      <div className="mt-7 grid gap-3 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search threads…"
                className="h-9 w-full rounded-lg border border-line bg-panel pl-9 pr-3 text-xs text-ink outline-none placeholder:text-faint focus:border-accent/40"
              />
            </div>
            {(["all", "Ladder", "Structured Text", "General"] as Filter[]).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10px] transition",
                  filter === item
                    ? "border-accent/30 bg-accent/10 text-accent-bright"
                    : "border-line bg-surface/50 text-faint hover:text-ink",
                )}
              >
                {item === "all" ? "All" : item}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {filtered.map((thread) => {
              const author = getUserByUsername(thread.author);
              const problem = thread.problemSlug ? getProblemBySlug(thread.problemSlug) : undefined;
              return (
                <div
                  key={thread.id}
                  className={cn(
                    "group relative rounded-xl border bg-panel/60 p-4 transition hover:border-lineStrong",
                    thread.pinned ? "border-accent/20" : "border-line",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex w-9 shrink-0 flex-col items-center gap-1">
                      <button
                        onClick={() => upvote(thread.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-faint transition hover:border-accent/30 hover:text-accent-bright"
                        aria-label="Upvote thread"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <span className="font-mono text-[8px] text-faint">{thread.upvotes}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {thread.pinned ? (
                          <Badge tone="emerald">
                            <Pin className="h-2.5 w-2.5" /> pinned
                          </Badge>
                        ) : null}
                        <Badge tone={thread.language === "Ladder" ? "emerald" : thread.language === "Structured Text" ? "cyan" : "neutral"}>
                          {thread.language}
                        </Badge>
                        {problem ? (
                          <Link
                            href={`/problems/${problem.slug}`}
                            className="font-mono text-[8px] text-accent-bright/80 hover:underline"
                          >
                            {problem.title}
                          </Link>
                        ) : null}
                      </div>
                      <button onClick={() => setSelectedId(thread.id)} className="block w-full text-left">
                        <h2 className="mt-1.5 text-sm font-semibold text-ink group-hover:text-accent-bright">
                          {thread.title}
                        </h2>
                        <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-muted">
                          {excerpt(thread.body)}
                        </p>
                      </button>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {thread.tags.map((tag) => (
                          <span key={tag} className="rounded bg-white/[0.035] px-1.5 py-0.5 font-mono text-[7.5px] text-faint">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="mt-2 flex items-center gap-2 border-t border-line/60 pt-2">
                        <Avatar
                          name={author?.name ?? thread.author}
                          gradient={author?.gradient ?? "from-slate-400 to-slate-600"}
                          size="xs"
                        />
                        <span className="text-[9px] text-muted">{author?.name ?? thread.author}</span>
                        <span className="font-mono text-[8px] text-faint">{relativeTime(thread.createdAt)}</span>
                        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[8px] text-faint">
                          <MessageSquare className="h-2.5 w-2.5" /> {thread.replies.length} replies
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line py-16 text-center">
                <Search className="mx-auto h-5 w-5 text-faint" />
                <p className="mt-2 text-xs text-faint">No threads match that filter.</p>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="space-y-3">
          <Card>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan/80" />
              <p className="text-sm font-semibold text-ink">Community</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: "engineers", value: "28.4k" },
                { label: "threads", value: threads.length },
                { label: "solutions", value: "1.28M" },
                { label: "countries", value: 74 },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-line bg-surface/40 p-2">
                  <p className="font-mono text-[7px] text-faint">{stat.label}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink">{stat.value}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber/80" />
              <p className="text-sm font-semibold text-ink">Top contributors</p>
            </div>
            <div className="mt-3 space-y-2">
              {users.slice(0, 4).map((user, index) => (
                <Link key={user.username} href={`/profile/${user.username}`} className="flex items-center gap-2">
                  <span className="w-3 font-mono text-[8px] text-faint">{index + 1}</span>
                  <Avatar name={user.name} gradient={user.gradient} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-[10px] text-muted">{user.name}</span>
                  <span className="font-mono text-[8px] text-amber">{user.solved} solved</span>
                </Link>
              ))}
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-accent/80" />
              <p className="text-sm font-semibold text-ink">House rules</p>
            </div>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-muted">
              <li>Explain the pattern, not just the answer.</li>
              <li>No safety advice without a risk-assessment caveat.</li>
              <li>Credit the person who found the bug.</li>
              <li>Tag your dialect and language.</li>
            </ul>
          </Card>
        </aside>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.title}
        description={
          selected
            ? `${selected.language} · ${selected.replies.length} replies · ${relativeTime(selected.createdAt)}`
            : undefined
        }
        size="lg"
        footer={
          selected ? (
            <div className="flex items-center gap-2">
              <input
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") postReply();
                }}
                placeholder="Add a reply…"
                className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-[11px] text-ink outline-none placeholder:text-faint focus:border-accent/40"
              />
              <Button variant="primary" size="sm" onClick={postReply}>
                <MessageSquare className="h-3 w-3" /> Reply
              </Button>
            </div>
          ) : undefined
        }
      >
        {selected ? (
          <div>
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <Avatar
                name={getUserByUsername(selected.author)?.name ?? selected.author}
                gradient={getUserByUsername(selected.author)?.gradient ?? "from-slate-400 to-slate-600"}
                size="sm"
              />
              <div>
                <p className="text-[11px] font-medium text-ink">
                  {getUserByUsername(selected.author)?.name ?? selected.author}
                </p>
                <p className="font-mono text-[8px] text-faint">@{selected.author}</p>
              </div>
              <button
                onClick={() => upvote(selected.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 font-mono text-[9px] text-muted hover:text-accent-bright"
              >
                <ArrowUp className="h-3 w-3" /> {selected.upvotes}
              </button>
            </div>
            <Markdown className="mt-3">{selected.body}</Markdown>
            <div className="mt-5 space-y-2">
              <p className="font-mono text-[8px] uppercase tracking-wider text-faint">
                {selected.replies.length} replies
              </p>
              {selected.replies.map((item) => {
                const author = getUserByUsername(item.author);
                return (
                  <div key={item.id} className="rounded-lg border border-line bg-surface/40 p-3">
                    <div className="flex items-center gap-2">
                      <Avatar
                        name={author?.name ?? item.author}
                        gradient={author?.gradient ?? "from-slate-400 to-slate-600"}
                        size="xs"
                      />
                      <span className="text-[10px] text-muted">{author?.name ?? item.author}</span>
                      <span className="font-mono text-[8px] text-faint">{item.createdAt}</span>
                      <span className="ml-auto inline-flex items-center gap-0.5 font-mono text-[8px] text-faint">
                        <ArrowUp className="h-2.5 w-2.5" /> {item.upvotes}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                );
              })}
              {selected.replies.length === 0 ? (
                <p className="py-4 text-center text-[10px] text-faint">No replies yet. Be the first.</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Start a thread"
        description="Ask a question, share a pattern, or post a commissioning story."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={createThread} disabled={!newTitle.trim() || !newBody.trim()}>
              <Plus className="h-3.5 w-3.5" /> Post thread
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="What is the question or pattern?"
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-faint focus:border-accent/40"
          />
          <div className="flex items-center gap-1.5">
            {(["General", "Ladder", "Structured Text"] as Discussion["language"][]).map((language) => (
              <button
                key={language}
                onClick={() => setNewLanguage(language)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10px]",
                  newLanguage === language
                    ? "border-accent/30 bg-accent/10 text-accent-bright"
                    : "border-line text-faint hover:text-ink",
                )}
              >
                {language}
              </button>
            ))}
            <span className="ml-auto inline-flex items-center gap-1 font-mono text-[8px] text-faint">
              <Code2 className="h-3 w-3" /> markdown supported
            </span>
          </div>
          <textarea
            value={newBody}
            onChange={(event) => setNewBody(event.target.value)}
            placeholder="Describe the problem, what you tried, and what the plant is doing…"
            rows={8}
            className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 font-mono text-[11px] leading-relaxed text-ink outline-none placeholder:text-faint focus:border-accent/40"
          />
        </div>
      </Modal>
    </div>
  );
}
