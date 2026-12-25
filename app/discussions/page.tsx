
"use client";

import Link from "next/link";
import { useState } from "react";

import { discussions } from "@/lib/data/discussions";

type Filter = "all" | "problem" | "general";

// Format timestamps in Jakarta time.
function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function DiscussionsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // Get all discussions, then filter and sort them.
  const filteredDiscussions = Object.entries(discussions)
    .filter(([id, discussion]) => {
      // Check discussion type.
      const matchesFilter =
        filter === "all" || discussion.type === filter;

      // Check search query.
      const searchText = [
        id,
        discussion.title,
        discussion.question.content,
        discussion.question.author,
        discussion.problem?.name,
        discussion.problem?.source,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        query.trim().toLowerCase()
      );

      return matchesFilter && matchesSearch;
    })
    // Newest discussions first.
    .sort(
      ([, a], [, b]) =>
        new Date(b.question.createdAt).getTime() -
        new Date(a.question.createdAt).getTime()
    );

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "problem", label: "Problem-related" },
    { value: "general", label: "General" },
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Top navigation */}
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
              CP
            </div>

            <span className="text-lg font-bold tracking-tight">
              CP Hub
            </span>
          </Link>

          <span className="hidden text-sm text-muted-foreground sm:block">
            Competitive Programming Community
          </span>
        </div>
      </header>

      {/* Main layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* Sidebar */}
        <aside className="hidden lg:block">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Navigation
          </p>

          <nav className="space-y-1">
            {[
              ["⌂", "Home", "/"],
              ["▤", "Discussions", "/discussions"],
              ["✎", "Editorials", "/editorials"],
              ["⌘", "Roadmap & Resources", "/roadmap"],
              ["◈", "Announcements", "/announcements"],
            ].map(([icon, label, href]) => (
              <Link
                key={label}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  label === "Discussions"
                    ? "bg-blue-600/10 font-semibold text-blue-600"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <span>{icon}</span>
                {label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Discussion feed */}
        <section className="min-w-0">

          {/* Page heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">
              Discussions
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Ask questions, share ideas, and learn together.
            </p>
          </div>

          {/* Search */}
          <div className="mb-4">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search discussions..."
              className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Filters */}
          <div className="mb-5 flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  filter === item.value
                    ? "bg-blue-600 text-white"
                    : "border border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Result count */}
          <p className="mb-3 text-xs text-muted-foreground">
            {filteredDiscussions.length}{" "}
            {filteredDiscussions.length === 1
              ? "discussion"
              : "discussions"}
          </p>

          {/* Discussion cards */}
          <div className="space-y-2">
            {filteredDiscussions.map(([id, discussion]) => (
              <Link
                key={id}
                href={`/discussions/${id}`}
                className="block rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-blue-500/50 hover:bg-muted/30"
              >
                {/* Problem information and answer count */}
                <div className="mb-2 flex items-center justify-between gap-3">
                  {discussion.type === "problem" && discussion.problem ? (
                    <span className="text-xs font-medium text-blue-600">
                      {discussion.problem.source} · {discussion.problem.rating}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      General
                    </span>
                  )}

                  <span className="shrink-0 text-xs text-muted-foreground">
                    {discussion.answers.length}{" "}
                    {discussion.answers.length === 1
                      ? "answer"
                      : "answers"}
                  </span>
                </div>

                {/* Discussion title */}
                <h2 className="text-sm font-semibold leading-6">
                  {discussion.title}
                </h2>

                {/* Content preview */}
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {discussion.question.content}
                </p>

                {/* Author and timestamp */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{discussion.question.author}</span>
                  <span>·</span>
                  <span>
                    {formatDateTime(discussion.question.createdAt)}
                  </span>
                </div>
              </Link>
            ))}

            {/* Empty search results */}
            {filteredDiscussions.length === 0 && (
              <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <p className="font-medium">
                  No discussions found
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different search or category.
                </p>
              </div>
            )}
          </div>

        </section>
      </div>
    </main>
  );
}
