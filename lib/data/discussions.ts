
export type DiscussionType = "problem" | "general";

export type Problem = {
  name: string;
  source: string;
  code: string;
  rating?: string;
  url: string;
};

export type Hint = {
  id: string;
  content: string;
};

export type Post = {
  id: string;
  author: string;
  authorInitial: string;
  createdAt: string;
  content: string;
  code?: string;
  hints?: Hint[];
};

export type DiscussionSummary = {
  id: string;
  type: DiscussionType;
  problem?: Problem;
  title: string;
  question: Post;
  answerCount: number;
};

export type Discussion = {
  id: string;
  type: DiscussionType;
  problem?: Problem;
  title: string;
  question: Post;
  answers: Post[];
};


// Database row types used by both discussion pages.

export type DbRelation<T> = T | T[] | null;

export type DbProblemRow = {
  name: string;
  source_domain: string;
  problem_code: string | null;
  rating: number | null;
  url: string;
  source: DbRelation<{
    name: string;
  }>;
};

export type DbDiscussionRow = {
  id: string;
  type: string;
  title: string;
  problem: DbRelation<DbProblemRow>;
};

export type DbPostRow = {
  id: string;
  discussion_id: string | null;
  post_type: string;
  author_id: string | null;
  content: string;
  code: string | null;
  created_at: string;

  author: DbRelation<{
    username: string | null;
  }>;

  hints?: {
    id: string;
    content: string;
    position: number;
  }[] | null;
};


// Supabase relationships can return either one object
// or an array. This helper handles both.

export function unwrapRelation<T>(
  value: DbRelation<T> | undefined
): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}


// Convert a database problem into the frontend format.

export function mapDbProblem(
  row: DbProblemRow | null
): Problem | undefined {
  if (!row) return undefined;

  const source = unwrapRelation(row.source);

  return {
    name: row.name,
    source: source?.name ?? row.source_domain ?? "Unknown source",
    code: row.problem_code ?? "",
    rating:
      row.rating === null
        ? undefined
        : String(row.rating),
    url: row.url,
  };
}


// Convert a database post into the frontend format.

export function mapDbPost(row: DbPostRow): Post {
  const profile = unwrapRelation(row.author);

  const author = profile?.username?.trim() || "Deleted user";

  const hints = [...(row.hints ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((hint) => ({
      id: hint.id,
      content: hint.content,
    }));

  return {
    id: row.id,
    author,
    authorInitial: author.charAt(0).toUpperCase() || "?",
    createdAt: row.created_at,
    content: row.content,
    ...(row.code ? { code: row.code } : {}),
    ...(hints.length > 0 ? { hints } : {}),
  };
}
