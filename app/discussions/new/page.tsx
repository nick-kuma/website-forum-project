
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { createClient } from "@/lib/supabase/client";

type DiscussionType = "problem" | "general";

type SourceStatus =
  | "idle"
  | "checking"
  | "known"
  | "unknown"
  | "invalid"
  | "error";

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

const labelClass =
  "mb-1.5 block text-sm font-medium";


// Extract and normalize the hostname from a URL.
// This follows the same normalization as our SQL function.
function getHostname(value: string): string | null {
  try {
    const parsed = new URL(value.trim());

    if (
      parsed.protocol !== "http:" &&
      parsed.protocol !== "https:"
    ) {
      return null;
    }

    return parsed.hostname
      .toLowerCase()
      .replace(/\.$/, "")
      .replace(/^www\./, "") || null;

  } catch {
    return null;
  }
}


export default function NewDiscussionPage() {
  const router = useRouter();

  // Discussion information.
  const [type, setType] = useState<DiscussionType>("problem");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [code, setCode] = useState("");

  // Problem information.
  const [problemUrl, setProblemUrl] = useState("");
  const [problemName, setProblemName] = useState("");
  const [problemCode, setProblemCode] = useState("");
  const [rating, setRating] = useState("");

  // Source detection.
  const [sourceStatus, setSourceStatus] =
    useState<SourceStatus>("idle");

  const [sourceName, setSourceName] = useState("");
  const [detectedSource, setDetectedSource] = useState("");

  // Submission.
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  
  // Automatically check the URL's hostname.
  useEffect(() => {
    if (type !== "problem") {
      setSourceStatus("idle");
      setDetectedSource("");
      return;
    }

    if (!problemUrl.trim()) {
      setSourceStatus("idle");
      setDetectedSource("");
      return;
    }

    const hostname = getHostname(problemUrl);

    if (!hostname) {
      setSourceStatus("invalid");
      setDetectedSource("");
      return;
    }

    let cancelled = false;

    setSourceStatus("checking");
    setDetectedSource("");

    // Avoid querying Supabase after every keystroke.
    const timeout = setTimeout(async () => {
      try {
        const supabase = createClient();

        const { data: domain, error: domainError } =
          await supabase
            .from("problem_source_domains")
            .select("source_id")
            .eq("hostname", hostname)
            .maybeSingle();

        if (domainError) throw domainError;

        if (cancelled) return;

        if (!domain) {
          setSourceStatus("unknown");
          return;
        }

        const { data: source, error: sourceError } =
          await supabase
            .from("problem_sources")
            .select("name")
            .eq("id", domain.source_id)
            .single();

        if (sourceError) throw sourceError;

        if (cancelled) return;

        setDetectedSource(source.name);
        setSourceStatus("known");

      } catch (error) {
        console.error("Source detection error:", error);

        if (!cancelled) {
          setSourceStatus("error");
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [problemUrl, type]);


  // Submit the discussion.
  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setFormError("");

    if (!title.trim() || !content.trim()) {
      setFormError("Please complete the title and description.");
      return;
    }

    if (type === "problem") {
      if (!problemUrl.trim() || !problemName.trim()) {
        setFormError("Please provide the problem URL and name.");
        return;
      }

      if (sourceStatus === "invalid") {
        setFormError("Please enter a valid HTTP or HTTPS URL.");
        return;
      }

      if (sourceStatus === "checking") {
        setFormError("Please wait for source detection to finish.");
        return;
      }

      if (rating.trim()) {
        const value = Number(rating);

        if (!Number.isInteger(value) || value < 0) {
          setFormError("Rating must be a non-negative integer.");
          return;
        }
      }
    }

    setSubmitting(true);

    try {
      const supabase = createClient();

      // Make sure the user is authenticated.
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        router.push("/auth/login");
        return;
      }

      let discussionId: string | null = null;

      if (type === "general") {
        // General discussion: no problem is attached.
        const { data, error } = await supabase.rpc(
          "create_discussion",
          {
            p_type: "general",
            p_title: title.trim(),
            p_content: content.trim(),
            p_problem_id: null,
            p_code: code.trim() || null,
          }
        );

        if (error) throw error;

        discussionId = data;

      } else {
        // Look up the hostname again before submission.
        // This makes the database lookup authoritative.
        const hostname = getHostname(problemUrl);

        if (!hostname) {
          throw new Error("Invalid problem URL.");
        }

        const { data: domain, error: domainError } =
          await supabase
            .from("problem_source_domains")
            .select("source_id")
            .eq("hostname", hostname)
            .maybeSingle();

        if (domainError) throw domainError;

        // Only ask for a custom source when the domain
        // genuinely isn't registered.
        const customSourceName = domain
          ? null
          : sourceName.trim();

        if (!domain && !customSourceName) {
          throw new Error("Please provide the problem source name.");
        }

        // Create both the problem and discussion atomically.
        const { data, error } = await supabase.rpc(
          "create_problem_discussion",
          {
            p_url: problemUrl.trim(),
            p_problem_name: problemName.trim(),
            p_title: title.trim(),
            p_content: content.trim(),
            p_problem_code: problemCode.trim() || null,
            p_rating: rating.trim() ? Number(rating) : null,
            p_custom_source_name: customSourceName || null,
            p_code: code.trim() || null,
          }
        );

        if (error) throw error;

        discussionId = data;
      }

      if (!discussionId) {
        throw new Error("The discussion was created without an ID.");
      }

      // Open the newly created discussion.
      router.push(`/discussions/${discussionId}`);
      router.refresh();

    } catch (error) {
      console.error("Discussion creation error:", error);

      setFormError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }


  return (
    <main className="min-h-screen bg-background text-foreground">

      <Header />

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">

        <Sidebar />

        <section className="min-w-0 max-w-3xl">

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
              New discussion
            </span>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">
              Create a discussion
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Ask a question and learn together with the community.
            </p>
          </div>


          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Discussion type */}
            <div>
              <label className={labelClass}>
                Discussion type
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setType("problem");
                    setFormError("");
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    type === "problem"
                      ? "bg-blue-600 text-white"
                      : "border border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Problem-related
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setType("general");
                    setFormError("");
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    type === "general"
                      ? "bg-blue-600 text-white"
                      : "border border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  General
                </button>
              </div>
            </div>


            {/* Problem information */}
            {type === "problem" && (
              <div className="space-y-4 rounded-xl border border-border bg-card p-5">

                <div>
                  <h2 className="font-semibold">
                    Problem information
                  </h2>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Link the problem so others know what you're discussing.
                  </p>
                </div>

                {/* Problem URL */}
                <div>
                  <label htmlFor="problem-url" className={labelClass}>
                    Problem URL *
                  </label>

                  <input
                    id="problem-url"
                    type="url"
                    required={type === "problem"}
                    value={problemUrl}
                    onChange={(event) =>
                      setProblemUrl(event.target.value)
                    }
                    placeholder="https://codeforces.com/problemset/problem/4/A"
                    className={inputClass}
                  />

                  {/* Source detection feedback */}
                  <div className="mt-2 text-xs">

                    {sourceStatus === "checking" && (
                      <p className="text-muted-foreground">
                        Checking problem source...
                      </p>
                    )}

                    {sourceStatus === "known" && (
                      <p className="text-green-600">
                        Recognized source: {detectedSource}
                      </p>
                    )}

                    {sourceStatus === "unknown" && (
                      <p className="text-amber-600">
                        Unknown website. Please enter its source name below.
                      </p>
                    )}

                    {sourceStatus === "invalid" && (
                      <p className="text-red-500">
                        Please enter a valid HTTP or HTTPS URL.
                      </p>
                    )}

                    {sourceStatus === "error" && (
                      <p className="text-red-500">
                        Could not check the source. Please try again.
                      </p>
                    )}

                  </div>
                </div>


                {/* Custom source fallback */}
                {sourceStatus === "unknown" && (
                  <div>
                    <label htmlFor="source-name" className={labelClass}>
                      Problem source name *
                    </label>

                    <input
                      id="source-name"
                      type="text"
                      required
                      value={sourceName}
                      onChange={(event) =>
                        setSourceName(event.target.value)
                      }
                      placeholder="e.g. My Online Judge"
                      className={inputClass}
                    />

                    <p className="mt-1 text-xs text-muted-foreground">
                      This source will be remembered for future problems
                      from the same website.
                    </p>
                  </div>
                )}


                {/* Problem name */}
                <div>
                  <label htmlFor="problem-name" className={labelClass}>
                    Problem name *
                  </label>

                  <input
                    id="problem-name"
                    type="text"
                    required={type === "problem"}
                    value={problemName}
                    onChange={(event) =>
                      setProblemName(event.target.value)
                    }
                    placeholder="e.g. Watermelon"
                    className={inputClass}
                  />
                </div>


                {/* Problem code and rating */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div>
                    <label htmlFor="problem-code" className={labelClass}>
                      Problem code
                    </label>

                    <input
                      id="problem-code"
                      type="text"
                      value={problemCode}
                      onChange={(event) =>
                        setProblemCode(event.target.value)
                      }
                      placeholder="e.g. 4A"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="rating" className={labelClass}>
                      Rating
                    </label>

                    <input
                      id="rating"
                      type="number"
                      min="0"
                      step="1"
                      value={rating}
                      onChange={(event) =>
                        setRating(event.target.value)
                      }
                      placeholder="e.g. 800"
                      className={inputClass}
                    />
                  </div>

                </div>
              </div>
            )}


            {/* Discussion content */}
            <div className="space-y-4 rounded-xl border border-border bg-card p-5">

              <h2 className="font-semibold">
                Discussion details
              </h2>

              <div>
                <label htmlFor="title" className={labelClass}>
                  Title *
                </label>

                <input
                  id="title"
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="What would you like to discuss?"
                  className={inputClass}
                />
              </div>


              <div>
                <label htmlFor="content" className={labelClass}>
                  Description *
                </label>

                <textarea
                  id="content"
                  required
                  rows={7}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Explain your question, approach, or what you're having trouble with..."
                  className={`${inputClass} resize-y`}
                />
              </div>


              <div>
                <label htmlFor="code" className={labelClass}>
                  Attached code (optional)
                </label>

                <textarea
                  id="code"
                  rows={7}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="Paste your C++, Python, or other code here..."
                  className={`${inputClass} resize-y font-mono`}
                />

                <p className="mt-1 text-xs text-muted-foreground">
                  You can leave this empty if your question doesn't need code.
                </p>
              </div>

            </div>


            {/* Error message */}
            {formError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-500">
                {formError}
              </div>
            )}


            {/* Submit */}
            <div className="flex flex-wrap items-center justify-end gap-3">

              <Link
                href="/discussions"
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create discussion"}
              </button>

            </div>

          </form>

        </section>
      </div>
    </main>
  );
}
