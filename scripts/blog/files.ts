// Filesystem helpers shared by check-post.ts and check-links.ts.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const POSTS = join(ROOT, "src/content/posts");

export type PostFile = {
  /** Absolute path of index.mdx (or <slug>.mdx). */
  file: string;
  /** Folder holding the post and its assets. */
  dir: string;
  category: string;
  slug: string;
  data: Record<string, unknown>;
  body: string;
  /** Lines before the body, to turn body line numbers into file line numbers. */
  offset: number;
};

/** Accepts a post folder, its index.mdx, or `<category>/<slug>`. */
export function resolvePost(arg: string | undefined): string {
  if (!arg) throw new Error("Pass a post folder, its index.mdx, or <category>/<slug>.");
  const candidates = [resolve(arg), join(POSTS, arg)];
  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isDirectory() && existsSync(join(c, "index.mdx"))) return join(c, "index.mdx");
    if (existsSync(c) && c.endsWith(".mdx")) return c;
  }
  throw new Error(`No post at ${arg} (looked for index.mdx under it and under src/content/posts/).`);
}

export function readPost(file: string): PostFile {
  const raw = readFileSync(file, "utf8");
  const parsed = matter(raw);
  const rel = file.slice(POSTS.length + 1).split("/");
  const name = rel[rel.length - 1].replace(/\.mdx$/, "");
  return {
    file,
    dir: dirname(file),
    category: rel[0],
    slug: name === "index" ? rel[rel.length - 2] : name,
    data: parsed.data,
    body: parsed.content,
    offset: raw.split("\n").length - parsed.content.split("\n").length,
  };
}

/** resolvePost + readPost for a CLI: prints the problem and exits 2 when there is no post. */
export function loadPost(arg: string | undefined): PostFile {
  try {
    return readPost(resolvePost(arg));
  } catch (e) {
    console.error((e as Error).message);
    process.exit(2);
  }
}

/** Every post's index.mdx (or <slug>.mdx) under src/content/posts. */
export function listPostFiles(): string[] {
  const out: string[] = [];
  for (const category of readdirSync(POSTS)) {
    const cdir = join(POSTS, category);
    if (!statSync(cdir).isDirectory()) continue;
    for (const entry of readdirSync(cdir)) {
      const p = join(cdir, entry);
      if (statSync(p).isDirectory() && existsSync(join(p, "index.mdx"))) out.push(join(p, "index.mdx"));
      else if (entry.endsWith(".mdx")) out.push(p);
    }
  }
  return out;
}

/** Slugs of src/content/<kind>/*.mdx (authors, series). Empty if the folder doesn't exist yet. */
export function registry(kind: "authors" | "series"): Set<string> {
  const dir = join(ROOT, "src/content", kind);
  if (!existsSync(dir)) return new Set();
  return new Set(readdirSync(dir).filter((f) => f.endsWith(".mdx")).map((f) => f.replace(/\.mdx$/, "")));
}

/** Route patterns from src/AppRoutes.tsx, e.g. `/blog/:category/:slug`. */
export function appRoutes(): string[] {
  const src = readFileSync(join(ROOT, "src/AppRoutes.tsx"), "utf8");
  return [...src.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
}

/** Redirect sources from vercel.json, e.g. `/wiki/:path*`. */
export function vercelRedirects(): { source: string; destination: string }[] {
  const file = join(ROOT, "vercel.json");
  if (!existsSync(file)) return [];
  const config = JSON.parse(readFileSync(file, "utf8")) as { redirects?: { source: string; destination: string }[] };
  return config.redirects ?? [];
}
