
"use client";

import Link from "next/link";
import { useState } from "react";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

import {
  editorials,
  type EditorialSource,
} from "@/lib/data/editorials";

type Filter = "All" | EditorialSource;

const filters: Filter[] = [
  "All",
  "Codeforces",
  "AtCoder",
  "CSES",
  "Other",
];

// Format dates in Jakarta time.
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

export default function EditorialsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  // Search and filter editorial entries.
  const filteredEditorials = editorials
    .filter((editorial) => {
      // Check selected problem source.
      const matchesFilter =
        filter === "All" || editorial.problem.source === filter;

      // Search across relevant fields.
      const searchText = [
        editorial.title,
        editorial.problem.name,
        editorial.problem.code,
        editorial.problem.source,
        editorial.author,
        editorial.summary,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        query.trim().toLowerCase()
      );

      return matchesFilter && matchesSearch;
    })
    // Newest editorials first.
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Shared header */}
      <Header />

      {/* Main layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* Shared sidebar */}
        <Sidebar activeItem="Editorials" />

        {/* Editorial library */}
        <section className="min-w-0">

          {/* Page heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">
              Editorials
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Explore solutions and approaches to competitive programming problems.
            </p>
          </div>

          {/* Search */}
          <div className="mb-4">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search problems, editorials, or authors..."
              className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Source filters */}
          <div className="mb-5 flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  filter === item
                    ? "bg-blue-600 text-white"
                    : "border border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Result count */}
          <p className="mb-3 text-xs text-muted-foreground">
            {filteredEditorials.length}{" "}
            {filteredEditorials.length === 1
              ? "editorial"
              : "editorials"}
          </p>

          {/* Editorial cards */}
          <div className="space-y-2">
            {filteredEditorials.map((editorial) => (
              <Link
                key={editorial.id}
                href={`/editorials/${editorial.id}`}
                className="block rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-blue-500/50 hover:bg-muted/30"
              >
                {/* Problem information and score */}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-blue-600">
                    {editorial.problem.source}
                    {" · "}
                    {editorial.problem.code}
                    {editorial.problem.rating !== "—" &&
                      ` · ${editorial.problem.rating}`}
                  </span>

                  {editorial.scoreLabel && (
                    <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                      {editorial.scoreLabel}
                    </span>
                  )}
                </div>

                {/* Editorial title */}
                <h2 className="text-sm font-semibold leading-6">
                  {editorial.problem.name} — {editorial.title}
                </h2>

                {/* Summary */}
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {editorial.summary}
                </p>

                {/* Author and timestamp */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{editorial.author}</span>
                  <span>·</span>
                  <span>{formatDateTime(editorial.createdAt)}</span>
                </div>
              </Link>
            ))}

            {/* Empty state */}
            {filteredEditorials.length === 0 && (
              <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <p className="font-medium">
                  No editorials found
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Try another search or select a different problem source.
                </p>
              </div>
            )}
          </div>

        </section>
      </div>
    </main>
  );
}
