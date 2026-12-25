
export type EditorialSource =
  | "Codeforces"
  | "AtCoder"
  | "CSES"
  | "Other";

export type EditorialProblem = {
  name: string;
  source: EditorialSource;
  code: string;
  rating: string;
  url: string;
};

export type Editorial = {
  id: string;
  problem: EditorialProblem;

  title: string;
  author: string;
  authorInitial: string;
  createdAt: string;

  // Optional score / solution coverage label.
  scoreLabel?: string;

  // Short description displayed in the library.
  summary: string;

  // Full editorial content, used on the individual page later.
  content: string;

  // Optional implementation.
  code?: string;
};

// Temporary sample data.
// Eventually this will come from Supabase.

export const editorials: Editorial[] = [
  {
    id: "watermelon-observation",

    problem: {
      name: "Watermelon",
      source: "Codeforces",
      code: "4A",
      rating: "800",
      url: "https://codeforces.com/problemset/problem/4/A",
    },

    title: "A Simple Observation",
    author: "username1",
    authorInitial: "U",
    createdAt: "2026-12-24T07:00:00.000Z",

    scoreLabel: "Full solution",

    summary:
      "An O(1) solution based on a simple observation about even numbers.",

    content:
      "Both resulting pieces must have positive and even weights. The smallest possible positive even number is 2. Therefore, the original weight must be even and greater than 2.",

    code: `int main() {
    int w;
    cin >> w;

    cout << (w > 2 && w % 2 == 0
        ? "YES" : "NO") << '\\n';
}`,
  },

  {
    id: "watermelon-mathematical",

    problem: {
      name: "Watermelon",
      source: "Codeforces",
      code: "4A",
      rating: "800",
      url: "https://codeforces.com/problemset/problem/4/A",
    },

    title: "Mathematical Explanation",
    author: "username2",
    authorInitial: "A",
    createdAt: "2026-12-25T03:00:00.000Z",

    scoreLabel: "Alternative explanation",

    summary:
      "A mathematical derivation of the necessary and sufficient conditions for a valid split.",

    content:
      "Suppose the two resulting weights are x and y. Both must be positive even integers. Since x + y = w, their sum must be even. Furthermore, their minimum possible sum is 4.",
  },

  {
    id: "frog-1-dp",

    problem: {
      name: "Frog 1",
      source: "AtCoder",
      code: "DP A",
      rating: "—",
      url: "https://atcoder.jp/contests/dp/tasks/dp_a",
    },

    title: "Dynamic Programming Approach",
    author: "username3",
    authorInitial: "B",
    createdAt: "2026-12-25T05:00:00.000Z",

    scoreLabel: "Full solution",

    summary:
      "Define dp[i] as the minimum cost required to reach stone i.",

    content:
      "We can reach each stone from either of the previous two stones. Therefore, our transition considers both possibilities and takes the minimum.",
  },

  {
    id: "dice-combinations",

    problem: {
      name: "Dice Combinations",
      source: "CSES",
      code: "1633",
      rating: "—",
      url: "https://cses.fi/problemset/task/1633",
    },

    title: "One-dimensional DP",
    author: "username4",
    authorInitial: "D",
    createdAt: "2026-12-25T06:00:00.000Z",

    scoreLabel: "Full solution",

    summary:
      "Count the number of ways to construct a sum using dice rolls from 1 to 6.",

    content:
      "Let dp[i] represent the number of ways to obtain sum i. Each final dice roll can contribute a value from 1 to 6.",
  },

  {
    id: "sample-partial",

    problem: {
      name: "Sample Problem",
      source: "Other",
      code: "S-01",
      rating: "—",
      url: "#",
    },

    title: "Partial Solution Using Greedy",
    author: "username5",
    authorInitial: "E",
    createdAt: "2026-12-25T08:00:00.000Z",

    scoreLabel: "35 points",

    summary:
      "An initial greedy approach that solves a restricted subset of the problem.",

    content:
      "This is an illustrative partial solution. It handles a restricted set of cases but does not solve the entire problem.",
  },
];
