
export type Problem = {
  name: string;
  source: string;
  code: string;
  rating: string;
  url: string;
};

export type Hint = {
  id: string;
  content: string;
};

// The common structure for questions and answers.
export type Post = {
  id: string;
  author: string;
  authorInitial: string;
  createdAt: string;
  content: string;
  code?: string;
  hints?: Hint[];
};

export type Discussion = {
  type: "problem" | "general";
  problem?: Problem;
  title: string;
  question: Post;
  answers: Post[];
};

// Temporary sample data.
// Supabase will eventually replace this object.

export const discussions: Record<string, Discussion> = {
  watermelon: {
    type: "problem",

    problem: {
      name: "Watermelon",
      source: "Codeforces",
      code: "4A",
      rating: "800",
      url: "https://codeforces.com/problemset/problem/4/A",
    },

    title: "Why doesn't my approach work?",

    question: {
      id: "question-watermelon",
      author: "username",
      authorInitial: "U",
      createdAt: "2026-12-24T07:00:00.000Z",

      content:
        "I understand that the number needs to be even, but I'm having trouble understanding the edge cases. Why doesn't every even number have a valid split? Could someone give me a hint?",

      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int w;
    cin >> w;

    if (w % 2 == 0) {
        cout << "YES\\n";
    } else {
        cout << "NO\\n";
    }
}`,
    },

    answers: [
      {
        id: "answer-1",
        author: "username2",
        authorInitial: "A",
        createdAt: "2026-12-24T08:00:00.000Z",

        content:
          "Remember that both pieces need to be positive and even. Think about the smallest possible value for each piece.",
      },

      {
        id: "answer-2",
        author: "username3",
        authorInitial: "B",
        createdAt: "2026-12-24T08:30:00.000Z",

        content:
          "Try thinking through these hints:",

        hints: [
          {
            id: "hint-1",
            content: "What is the smallest positive even weight?",
          },
          {
            id: "hint-2",
            content:
              "You need two pieces, and each must be at least that minimum value.",
          },
          {
            id: "hint-3",
            content:
              "A valid split exists when the original weight is even and greater than 2.",
          },
        ],

        code: `int main() {
    int w;
    cin >> w;

    cout << (w > 2 && w % 2 == 0
        ? "YES" : "NO") << '\\n';
}`,
      },
    ],
  },

  "way-too-long-words": {
    type: "problem",

    problem: {
      name: "Way Too Long Words",
      source: "Codeforces",
      code: "71A",
      rating: "800",
      url: "https://codeforces.com/problemset/problem/71/A",
    },

    title: "How should I handle string abbreviation?",

    question: {
      id: "question-71a",
      author: "username4",
      authorInitial: "D",
      createdAt: "2026-12-23T10:00:00.000Z",

      content:
        "I understand that I need to abbreviate long words, but I'm not sure how to construct the resulting string. Is there a simple way to do this?",
    },

    answers: [
      {
        id: "answer-3",
        author: "username5",
        authorInitial: "E",
        createdAt: "2026-12-23T10:30:00.000Z",

        content:
          "You can use the first character, then the number of characters between the first and last, and finally the last character.",
      },
    ],
  },

  "learning-dp": {
  type: "general",

  title: "How should I approach learning DP?",

  question: {
    id: "question-dp",
    author: "username4",
    authorInitial: "D",
    createdAt: "2026-12-25T03:00:00.000Z",

    content:
      "I'm looking for a good progression of problems and concepts to learn dynamic programming. I've encountered basic DP problems before, but I struggle when the transitions get more complicated.",
  },

    answers: [
        {
        id: "answer-dp",
        author: "username5",
        authorInitial: "E",
        createdAt: "2026-12-25T04:00:00.000Z",

        content:
            "I'd recommend starting with basic 1D DP, then moving to grid DP, knapsack, and eventually more advanced techniques. Focus on identifying the state and transitions.",
        },
    ],
    },
};
