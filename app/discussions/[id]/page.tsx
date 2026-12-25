
import { notFound } from "next/navigation";
import Link from "next/link";

import { Suspense } from "react";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

import { createClient } from "@/lib/supabase/server";

import {
  mapDbPost,
  mapDbProblem,
  unwrapRelation,
  type DbDiscussionRow,
  type DbPostRow,
  type Discussion,
  type Post,
} from "@/lib/data/discussions";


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


// Reusable component for displaying attached code.
function CodeDetails({ code }: { code: string }) {
  return (
    <details className="mt-5 overflow-hidden rounded-lg border border-border">
      <summary className="cursor-pointer bg-muted/50 px-4 py-3 text-sm font-medium hover:bg-muted">
        View attached code
      </summary>

      <pre className="overflow-x-auto bg-muted/30 p-4 text-sm leading-6">
        <code>{code}</code>
      </pre>
    </details>
  );
}


// Reusable component for displaying post content,
// optional code, and optional hints.
function PostContent({ post }: { post: Post }) {
  return (
    <>
      <p className="text-sm leading-7">{post.content}</p>

      {post.code && (
        <CodeDetails code={post.code} />
      )}

      {post.hints && post.hints.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-sm font-semibold">Hints</p>

          {post.hints.map((hint, index) => (
            <details
              key={hint.id}
              className="rounded-lg border border-border"
            >
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:bg-muted">
                Hint {index + 1}
              </summary>

              <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                {hint.content}
              </p>
            </details>
          ))}
        </div>
      )}
    </>
  );
}


// Reusable component for displaying a post's author.
function PostAuthor({
  post,
  label,
}: {
  post: Post;
  label?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted font-semibold">
        {post.authorInitial}
      </div>

      <div>
        <p className="text-sm font-semibold">{post.author}</p>

        <p className="text-xs text-muted-foreground">
          {label ? `${label} ` : ""}
          {formatDateTime(post.createdAt)}
        </p>
      </div>
    </div>
  );
}


// Individual answer.
function AnswerCard({ post }: { post: Post }) {
  return (
    <article className="mb-4 rounded-xl border border-border bg-card p-5">
      <PostAuthor post={post} />
      <PostContent post={post} />
    </article>
  );
}


// Main discussion page.
export default function DiscussionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-8">
          Loading discussion...
        </div>
      }
    >
      <DiscussionContent params={params} />
    </Suspense>
  );
}

async function DiscussionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();


  // Fetch the discussion and its associated problem.
  const {
    data: rawDiscussion,
    error: discussionError,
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
    .eq("id", id)
    .maybeSingle();

  if (discussionError) {
    console.error("Error loading discussion:", discussionError);
    throw new Error("Unable to load this discussion.");
  }

  if (!rawDiscussion) {
    notFound();
  }

  const discussionRow =
    rawDiscussion as unknown as DbDiscussionRow;


  // Fetch its question, answers, authors, and hints.
  const {
    data: rawPosts,
    error: postsError,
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
      ),
      hints (
        id,
        content,
        position
      )
    `)
    .eq("discussion_id", id)
    .order("created_at", { ascending: true });

  if (postsError) {
    console.error("Error loading discussion posts:", postsError);
    throw new Error("Unable to load discussion posts.");
  }

  const postRows = (rawPosts ?? []) as unknown as DbPostRow[];


  // Separate the original question and its answers.
  const questionRow = postRows.find(
    (post) => post.post_type === "question"
  );

  if (!questionRow) {
    notFound();
  }

  const answerRows = postRows.filter(
    (post) => post.post_type === "answer"
  );


  // Convert database data into the frontend structure.
  const problem = mapDbProblem(
    unwrapRelation(discussionRow.problem)
  );

  const discussion: Discussion = {
    id: discussionRow.id,

    type:
      discussionRow.type === "general"
        ? "general"
        : "problem",

    title: discussionRow.title,

    question: mapDbPost(questionRow),

    answers: answerRows.map(mapDbPost),

    ...(problem ? { problem } : {}),
  };


  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Top navigation */}
      <Header />

      {/* Main layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* Sidebar */}
        <Sidebar />

        {/* Discussion content */}
        <section className="min-w-0">

          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-sm">
            <Link
              href="/discussions"
              className="text-blue-600 hover:underline"
            >
              Discussions
            </Link>

            <span className="text-muted-foreground">/</span>

            <span className="text-muted-foreground">
              {discussion.type === "problem"
                ? "Problem discussion"
                : "General discussion"}
            </span>
          </div>


          {/* Problem information */}
          {discussion.type === "problem" && discussion.problem && (
            <div className="mb-6 rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-md bg-blue-600/10 px-2.5 py-1 text-xs font-semibold text-blue-600">
                  {discussion.problem.source}
                </span>

                {discussion.problem.code && (
                  <span className="text-xs text-muted-foreground">
                    Problem {discussion.problem.code}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight">
                {discussion.problem.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                {discussion.problem.rating && (
                  <span className="rounded-md border border-border px-2.5 py-1 text-sm font-medium">
                    {discussion.problem.rating}
                  </span>
                )}

                <a
                  href={discussion.problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline"
                >
                  View original problem ↗
                </a>
              </div>
            </div>
          )}


          {/* Original question */}
          <article className="rounded-xl border border-border bg-card p-5">
            <PostAuthor
              post={discussion.question}
              label="Asked"
            />

            <h2 className="mb-3 text-lg font-semibold">
              {discussion.title}
            </h2>

            <PostContent post={discussion.question} />
          </article>


          {/* Answers */}
          <div className="mt-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Answers{" "}
                <span className="text-muted-foreground">
                  ({discussion.answers.length})
                </span>
              </h2>

              <span className="text-sm text-muted-foreground">
                Oldest first
              </span>
            </div>

            {discussion.answers.map((answer) => (
              <AnswerCard key={answer.id} post={answer} />
            ))}
          </div>


          {/* Reply prompt */}
          <div className="mt-6 rounded-xl border border-dashed border-border p-5 text-center">
            <p className="text-sm text-muted-foreground">
              Have something to contribute?
            </p>

            <a
              href="/auth/login"
              className="mt-2 inline-block text-sm font-semibold text-blue-600 hover:underline"
            >
              Sign in to reply →
            </a>
          </div>

        </section>
      </div>
    </main>
  );
}
