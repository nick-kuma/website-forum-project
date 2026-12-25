
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

import {
  mapDbPost,
  mapDbProblem,
  unwrapRelation,
  type DbDiscussionRow,
  type DbPostRow,
  type DiscussionSummary,
  type DiscussionType,
} from "@/lib/data/discussions";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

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

  const [discussions, setDiscussions] = useState<DiscussionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);


  // Load discussions from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadDiscussions() {
      const supabase = createClient();

      try {
        // First, get all discussions and their associated problems.
        const {
          data: rawDiscussions,
          error: discussionsError,
        } = await supabase
          .from("discussions")
          .select(`
            id,
            type,
            title,
            problem:problems!discussions_problem_id_fkey (
              name,
              source_domain,
              problem_code,
              rating,
              url,
              source:problem_sources!problems_source_id_fkey (
                name
              )
            )
          `)
          .order("created_at", { ascending: false });

        if (discussionsError) throw discussionsError;

        const discussionRows =
          (rawDiscussions ?? []) as unknown as DbDiscussionRow[];

        // No discussions yet.
        if (discussionRows.length === 0) {
          if (!cancelled) setDiscussions([]);
          return;
        }

        const discussionIds = discussionRows.map((row) => row.id);

        // Get all question posts.
        const {
          data: rawQuestions,
          error: questionsError,
        } = await supabase
          .from("posts")
          .select(`
            id,
            discussion_id,
            post_type,
            author_id,
            content,
            code,
            created_at,
            author:profiles!posts_author_id_fkey (
              username
            )
          `)
          .in("discussion_id", discussionIds)
          .eq("post_type", "question");

        if (questionsError) throw questionsError;

        // Get answer post IDs so we can count answers.
        const {
          data: rawAnswers,
          error: answersError,
        } = await supabase
          .from("posts")
          .select("discussion_id")
          .in("discussion_id", discussionIds)
          .eq("post_type", "answer");

        if (answersError) throw answersError;

        const questionRows =
          (rawQuestions ?? []) as unknown as DbPostRow[];

        const questionByDiscussion = new Map<string, DbPostRow>();

        for (const question of questionRows) {
          if (question.discussion_id) {
            questionByDiscussion.set(
              question.discussion_id,
              question
            );
          }
        }

        const answerCounts = new Map<string, number>();

        for (const answer of rawAnswers ?? []) {
          const discussionId = answer.discussion_id;

          if (discussionId) {
            answerCounts.set(
              discussionId,
              (answerCounts.get(discussionId) ?? 0) + 1
            );
          }
        }

        // Combine everything into the format used by the UI.
        const result: DiscussionSummary[] = [];

        for (const row of discussionRows) {
          const question = questionByDiscussion.get(row.id);

          // Skip incomplete discussions without a question post.
          if (!question) continue;

          const problem = mapDbProblem(
            unwrapRelation(row.problem)
          );

          const discussionType: DiscussionType =
            row.type === "general" ? "general" : "problem";

          result.push({
            id: row.id,
            type: discussionType,
            title: row.title,
            question: mapDbPost(question),
            answerCount: answerCounts.get(row.id) ?? 0,
            ...(problem ? { problem } : {}),
          });
        }

        // Sort by the question's creation time.
        result.sort(
          (a, b) =>
            new Date(b.question.createdAt).getTime() -
            new Date(a.question.createdAt).getTime()
        );

        if (!cancelled) {
          setDiscussions(result);
        }

      } catch (err) {
        console.error("Error loading discussions:", err);

        if (!cancelled) {
          setError(true);
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDiscussions();

    return () => {
      cancelled = true;
    };
  }, []);


  // Apply search and category filters.
  const filteredDiscussions = discussions.filter((discussion) => {
    const matchesFilter =
      filter === "all" || discussion.type === filter;

    const searchText = [
      discussion.id,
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
  });


  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "problem", label: "Problem-related" },
    { value: "general", label: "General" },
  ];


  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Top navigation */}
      <Header />

      {/* Main layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* Sidebar */}
        <Sidebar />

        {/* Discussion feed */}
        <section className="min-w-0">

          {/* Page heading */}
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Discussions
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Ask questions, share ideas, and learn together.
              </p>
            </div>

            <Link
              href="/discussions/new"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              + New discussion
            </Link>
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
          {!loading && !error && (
            <p className="mb-3 text-xs text-muted-foreground">
              {filteredDiscussions.length}{" "}
              {filteredDiscussions.length === 1
                ? "discussion"
                : "discussions"}
            </p>
          )}

          {/* Discussion cards */}
          <div className="space-y-2">

            {/* Loading state */}
            {loading && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Loading discussions...
              </p>
            )}

            {/* Error state */}
            {!loading && error && (
              <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <p className="font-medium">
                  Couldn't load discussions
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Please refresh the page and try again.
                </p>
              </div>
            )}

            {/* Discussion results */}
            {!loading && !error && filteredDiscussions.map((discussion) => (
              <Link
                key={discussion.id}
                href={`/discussions/${discussion.id}`}
                className="block rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-blue-500/50 hover:bg-muted/30"
              >
                {/* Problem information and answer count */}
                <div className="mb-2 flex items-center justify-between gap-3">
                  {discussion.type === "problem" && discussion.problem ? (
                    <span className="text-xs font-medium text-blue-600">
                      {discussion.problem.source}
                      {discussion.problem.rating
                        ? ` · ${discussion.problem.rating}`
                        : ""}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      General
                    </span>
                  )}

                  <span className="shrink-0 text-xs text-muted-foreground">
                    {discussion.answerCount}{" "}
                    {discussion.answerCount === 1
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
            {!loading && !error && filteredDiscussions.length === 0 && (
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
