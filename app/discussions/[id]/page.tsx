
export default function DiscussionPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Top navigation */}
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
              CP
            </div>
            <span className="text-lg font-bold tracking-tight">
              CP Hub
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-muted-foreground sm:block">
              Competitive Programming Community
            </span>
            <a
              href="/auth/login"
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
            >
              Sign in
            </a>
          </div>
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
              ["⌂", "Home"],
              ["▤", "Discussions"],
              ["✎", "Editorials"],
              ["⌘", "Roadmap & Resources"],
              ["◈", "Announcements"],
            ].map(([icon, label]) => (
              <div
                key={label}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  label === "Discussions"
                    ? "bg-blue-600/10 font-semibold text-blue-600"
                    : "text-muted-foreground"
                }`}
              >
                <span>{icon}</span>
                {label}
              </div>
            ))}
          </nav>
        </aside>

        {/* Discussion content */}
        <section className="min-w-0">

          {/* Breadcrumb */}
          <div className="mb-6 text-sm text-muted-foreground">
            Discussions / Problem discussion
          </div>

          {/* Problem information */}
          <div className="mb-6 rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-md bg-blue-600/10 px-2.5 py-1 text-xs font-semibold text-blue-600">
                Codeforces
              </span>
              <span className="text-xs text-muted-foreground">
                Problem 4A
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight">
              Watermelon
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="rounded-md border border-border px-2.5 py-1 text-sm font-medium">
                800
              </span>

              <a
                href="https://codeforces.com/problemset/problem/4/A"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline"
              >
                View original problem ↗
              </a>
            </div>
          </div>

          {/* Original question */}
          <article className="rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted font-semibold">
                U
              </div>

              <div>
                <p className="text-sm font-semibold">username</p>
                <p className="text-xs text-muted-foreground">
                  Asked 2 hours ago
                </p>
              </div>
            </div>

            <h2 className="mb-3 text-lg font-semibold">
              Why doesn't my approach work?
            </h2>

            <p className="text-sm leading-7 text-muted-foreground">
              I understand that the number needs to be even,
              but I'm having trouble understanding the edge cases.
              Why doesn't every even number have a valid split?
              Could someone give me a hint?
            </p>

            {/* Optional code */}
            <details className="mt-5 overflow-hidden rounded-lg border border-border">
              <summary className="cursor-pointer bg-muted/50 px-4 py-3 text-sm font-medium hover:bg-muted">
                View attached code
              </summary>

              <pre className="overflow-x-auto bg-muted/30 p-4 text-sm leading-6">
                <code>{`#include <bits/stdc++.h>
using namespace std;

int main() {
    int w;
    cin >> w;

    if (w % 2 == 0) {
        cout << "YES\\n";
    } else {
        cout << "NO\\n";
    }
}`}</code>
              </pre>
            </details>
          </article>

          {/* Answers */}
          <div className="mt-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Answers <span className="text-muted-foreground">(2)</span>
              </h2>

              <span className="text-sm text-muted-foreground">
                Oldest first
              </span>
            </div>

            {/* Normal answer */}
            <article className="mb-4 rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted font-semibold">
                  A
                </div>

                <div>
                  <p className="text-sm font-semibold">username2</p>
                  <p className="text-xs text-muted-foreground">
                    1 hour ago · Normal reply
                  </p>
                </div>
              </div>

              <p className="text-sm leading-7">
                Remember that both pieces need to be positive
                and even. Think about the smallest possible
                value for each piece.
              </p>
            </article>

            {/* Hint ladder answer */}
            <article className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted font-semibold">
                  B
                </div>

                <div>
                  <p className="text-sm font-semibold">username3</p>
                  <p className="text-xs text-muted-foreground">
                    30 minutes ago · Hint ladder
                  </p>
                </div>
              </div>

              <div className="mb-4 text-sm leading-7">
                Try thinking through these hints:
              </div>

              <div className="space-y-2">
                <details className="rounded-lg border border-border">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:bg-muted">
                    Hint 1
                  </summary>
                  <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                    What is the smallest positive even number?
                  </p>
                </details>

                <details className="rounded-lg border border-border">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:bg-muted">
                    Hint 2
                  </summary>
                  <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                    You need two pieces, and each must be
                    at least that minimum value.
                  </p>
                </details>

                <details className="rounded-lg border border-border">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:bg-muted">
                    Hint 3
                  </summary>
                  <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                    What is the smallest possible total weight?
                  </p>
                </details>
              </div>

              {/* Optional solution code */}
              <details className="mt-4 overflow-hidden rounded-lg border border-border">
                <summary className="cursor-pointer bg-muted/50 px-4 py-3 text-sm font-medium hover:bg-muted">
                  View solution code
                </summary>
                <pre className="overflow-x-auto bg-muted/30 p-4 text-sm">
                  <code>{`int main() {
    int w;
    cin >> w;

    cout << (w > 2 && w % 2 == 0
        ? "YES" : "NO") << '\\n';
}`}</code>
                </pre>
              </details>
            </article>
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
