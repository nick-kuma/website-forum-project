
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

import { editorials } from "@/lib/data/editorials";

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

// Reusable component for displaying solution code.
function CodeDetails({ code }: { code: string }) {
  return (
    <details className="mt-5 overflow-hidden rounded-lg border border-border">
      <summary className="cursor-pointer bg-muted/50 px-4 py-3 text-sm font-medium hover:bg-muted">
        View solution code
      </summary>

      <pre className="overflow-x-auto bg-muted/30 p-4 text-sm leading-6">
        <code>{code}</code>
      </pre>
    </details>
  );
}

// Main editorial page.
export default function EditorialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-8">
          Loading editorial...
        </div>
      }
    >
      <EditorialContent params={params} />
    </Suspense>
  );
}

// Actual editorial content.
async function EditorialContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const editorial = editorials.find(
    (item) => item.id === id
  );

  if (!editorial) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Shared header */}
      <Header />

      {/* Main layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* Shared sidebar */}
        <Sidebar activeItem="Editorials" />

        {/* Editorial content */}
        <section className="min-w-0">

          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-sm">
            <Link
              href="/editorials"
              className="text-blue-600 hover:underline"
            >
              Editorials
            </Link>

            <span className="text-muted-foreground">/</span>

            <span className="text-muted-foreground">
              Editorial
            </span>
          </div>

          {/* Problem information */}
          <div className="mb-6 rounded-xl border border-border bg-card p-5">

            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-md bg-blue-600/10 px-2.5 py-1 text-xs font-semibold text-blue-600">
                {editorial.problem.source}
              </span>

              <span className="text-xs text-muted-foreground">
                Problem {editorial.problem.code}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight">
              {editorial.problem.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              {editorial.problem.rating !== "—" && (
                <span className="rounded-md border border-border px-2.5 py-1 text-sm font-medium">
                  {editorial.problem.rating}
                </span>
              )}

              <a
                href={editorial.problem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline"
              >
                View original problem ↗
              </a>
            </div>
          </div>

          {/* Editorial article */}
          <article className="rounded-xl border border-border bg-card p-5">

            {/* Editorial metadata */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

              <div>
                <p className="text-xs text-muted-foreground">
                  WRITTEN BY
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {editorial.author}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDateTime(editorial.createdAt)}
                </p>
              </div>

              {editorial.scoreLabel && (
                <span className="rounded-md bg-muted px-3 py-1.5 text-xs font-medium">
                  {editorial.scoreLabel}
                </span>
              )}
            </div>

            <div className="border-t border-border pt-5">

              {/* Editorial title */}
              <h2 className="mb-3 text-xl font-bold tracking-tight">
                {editorial.title}
              </h2>

              {/* Summary */}
              <p className="mb-6 text-sm leading-7 text-muted-foreground">
                {editorial.summary}
              </p>

              {/* Editorial body */}
              <div className="text-sm leading-7 whitespace-pre-wrap">
                {editorial.content}
              </div>

              {/* Optional solution code */}
              {editorial.code && (
                <CodeDetails code={editorial.code} />
              )}

            </div>
          </article>

        </section>
      </div>
    </main>
  );
}
