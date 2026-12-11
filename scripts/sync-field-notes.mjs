// Writes src/content/community/field-notes.json from the "Show and tell"
// discussions in open-lakehouse/open-lakehouse.
//
//   GITHUB_TOKEN=<token> node scripts/sync-field-notes.mjs
//
// GitHub's GraphQL API rejects anonymous requests, so without GITHUB_TOKEN the
// script exits 0 and leaves the committed file alone. It is not part of the
// Vercel build yet; run it by hand when the file should change.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Plain Node cannot import the TypeScript constants in src/lib/giscus.ts, so
// these mirror them. Keep the two in step.
const OWNER = "open-lakehouse";
const REPO = "open-lakehouse";
const SHOW_AND_TELL_CATEGORY_ID = "DIC_kwDOSiSuVc4DBMYM";

const GRAPHQL_URL = "https://api.github.com/graphql";
const OUT_FILE = resolve("src/content/community/field-notes.json");
const LIMIT = 12;
const EXCERPT_CHARS = 180;

const QUERY = `query ($owner: String!, $name: String!, $categoryId: ID!, $first: Int!) {
  repository(owner: $owner, name: $name) {
    discussions(first: $first, categoryId: $categoryId, orderBy: { field: CREATED_AT, direction: DESC }) {
      nodes { title url createdAt body author { login avatarUrl } }
    }
  }
}`;

/** Plain-text teaser: markdown links and emphasis stripped, cut at a word. */
export const excerpt = (body = "") => {
  const text = body
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= EXCERPT_CHARS) return text;
  const cut = text.lastIndexOf(" ", EXCERPT_CHARS);
  return `${text.slice(0, cut > 0 ? cut : EXCERPT_CHARS)}…`;
};

export const toFieldNotes = (nodes) =>
  nodes.map((n) => ({
    title: n.title,
    url: n.url,
    author: n.author?.login ?? "ghost",
    avatar: n.author?.avatarUrl ?? null,
    createdAt: n.createdAt,
    excerpt: excerpt(n.body),
  }));

/** Latest Show and tell discussions. `fetchImpl` is injectable for tests. */
export const fetchFieldNotes = async ({ token, fetchImpl = fetch, limit = LIMIT }) => {
  const res = await fetchImpl(GRAPHQL_URL, {
    method: "POST",
    headers: {
      authorization: `bearer ${token}`,
      "content-type": "application/json",
      "user-agent": "open-lakehouse-field-notes-sync",
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { owner: OWNER, name: REPO, categoryId: SHOW_AND_TELL_CATEGORY_ID, first: limit },
    }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL returned HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GitHub GraphQL error: ${json.errors[0].message}`);
  return toFieldNotes(json.data.repository.discussions.nodes);
};

const main = async () => {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log("[field-notes] GITHUB_TOKEN not set; leaving field-notes.json unchanged");
    return;
  }
  const notes = await fetchFieldNotes({ token });
  writeFileSync(OUT_FILE, JSON.stringify(notes, null, 2) + "\n");
  console.log(`[field-notes] wrote ${notes.length} entries to ${OUT_FILE}`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
