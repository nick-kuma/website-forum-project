
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import {
  discussions,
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

// Actual discussion content.
async function DiscussionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const discussion = discussions[id];

  if (!discussion) {
    notFound();
  }

  // Sidebar navigation.
  const navigation = [
    { icon: "⌂", label: "Home", href: "/" },
    { icon: "▤", label: "Discussions", href: "/discussions" },
    { icon: "✎", label: "Editorials", href: "/editorials" },
    { icon: "⌘", label: "Roadmap & Resources", href: "/roadmap" },
    { icon: "◈", label: "Announcements", href: "/announcements" },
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
            {navigation.map((item) => {
              const active = item.label === "Discussions";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                    active
                      ? "bg-blue-600/10 font-semibold text-blue-600"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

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

                <span className="text-xs text-muted-foreground">
                  Problem {discussion.problem.code}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight">
                {discussion.problem.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="rounded-md border border-border px-2.5 py-1 text-sm font-medium">
                  {discussion.problem.rating}
                </span>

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
