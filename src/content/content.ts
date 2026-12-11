import type { ComponentType } from "react";
import { lazyWithPreload } from "@/lib/lazyWithPreload";
// Frontmatter only, so the entry chunk does not carry every post body (see
// scripts/vite-post-frontmatter.ts).
import postFrontmatter from "virtual:post-frontmatter";
import thumbIceberg from "@/assets/blog-iceberg.jpg";
import thumbDelta from "@/assets/blog-delta.jpg";
import thumbAgentic from "@/assets/blog-agentic.jpg";

const categoryThumbnails: Record<string, string> = {
  iceberg: thumbIceberg,
  "delta-lake": thumbDelta,
  agentic: thumbAgentic,
};

type MdxModule = {
  default: ComponentType<any>;
  frontmatter?: Record<string, any>;
};

const postBodyLoaders = import.meta.glob("./posts/**/*.mdx") as Record<string, () => Promise<MdxModule>>;
const postBodyPreloads = new Map<string, () => Promise<unknown>>();
const authorMods = import.meta.glob("./authors/*.mdx", { eager: true }) as Record<string, MdxModule>;
const seriesMods = import.meta.glob("./series/*.mdx", { eager: true }) as Record<string, MdxModule>;
const thumbMods = import.meta.glob("./posts/**/thumbnail.{png,jpg,jpeg,webp,avif}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export type Surface = "blog" | "learn";
export type Status = "published" | "preview" | "draft";
export type Kind = "post" | "getting-started" | "deep-dive" | "concept" | "tutorial";

export type Author = {
  slug: string;
  name: string;
  avatar?: string;
  role?: string;
  twitter?: string;
  github?: string;
  linkedin?: string;
  Component: ComponentType<any>;
};

/** A run of posts read in order, defined in src/content/series/<slug>.mdx. */
export type Series = {
  slug: string;
  title: string;
  /** One sentence shown in the series box on every part. */
  description?: string;
};

export type Post = {
  slug: string;
  category: string;
  title: string;
  /** Optional deck rendered under the title on the post page. */
  subtitle?: string;
  date: string;
  authorSlug: string;
  authorSlugs: string[];
  excerpt?: string;
  tags: string[];
  thumbnail?: string;
  /** Where this content should appear. */
  include: Surface[];
  status: Status;
  kind: Kind;
  readingTime?: number;
  /** Optional explainer YouTube id rendered above the article. */
  video?: string;
  /** Original source metadata for republished content. */
  originalUrl?: string;
  originalPublisher?: string;
  /**
   * Link-out entry: the post lives only at this URL. Cards open it in a new tab
   * and the local route redirects there; there is no local copy of the body.
   */
  externalUrl?: string;
  /** Registry key for an optional flow diagram component (see FlowDiagram.tsx). */
  flowDiagram?: string;
  /** Slug of the series this post belongs to (src/content/series/<slug>.mdx). */
  series?: string;
  /** Position in the series. Parts are ordered by this, then by date. */
  seriesPart?: number;
  /** Raw MDX source (frontmatter included) for "view as Markdown" + LLM export. */
  raw: string;
  Component: ComponentType<any>;
};

function parseAuthors(): Record<string, Author> {
  const out: Record<string, Author> = {};
  for (const path of Object.keys(authorMods)) {
    const slug = path.split("/").pop()!.replace(/\.mdx$/, "");
    const data = authorMods[path].frontmatter ?? {};
    out[slug] = {
      slug,
      name: data.name ?? slug,
      avatar: data.avatar,
      role: data.role,
      twitter: data.twitter,
      github: data.github,
      linkedin: data.linkedin,
      Component: authorMods[path].default,
    };
  }
  return out;
}

function parsePosts(): Post[] {
  const posts: Post[] = [];
  for (const path of Object.keys(postFrontmatter)) {
    const parts = path.replace(/^\.\/posts\//, "").split("/");
    const category = parts[0];
    const file = parts[parts.length - 1].replace(/\.mdx$/, "");
    const slug = file === "index" && parts.length >= 3 ? parts[parts.length - 2] : file;
    const data = postFrontmatter[path] ?? {};
    const dir = path.substring(0, path.lastIndexOf("/"));
    const colocatedThumb = Object.keys(thumbMods).find((p) => p.startsWith(dir + "/"));
    const authorList: string[] = Array.isArray(data.authors)
      ? data.authors
      : data.author
        ? [data.author]
        : [];
    const include: Surface[] = Array.isArray(data.include) && data.include.length
      ? (data.include as Surface[])
      : ["blog"]; // default: legacy posts go to blog
    const status: Status = (data.status as Status) ?? "published";
    if (status === "draft") continue;
    const body = lazyWithPreload(postBodyLoaders[path], null);
    postBodyPreloads.set(`${category}/${slug}`, body.preload);
    posts.push({
      slug,
      category,
      title: data.title ?? slug,
      subtitle: data.subtitle ? String(data.subtitle) : undefined,
      date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
      authorSlug: authorList[0] ?? "",
      authorSlugs: authorList,
      excerpt: data.excerpt,
      tags: data.tags ?? [],
      thumbnail: data.thumbnail ?? (colocatedThumb ? thumbMods[colocatedThumb] : categoryThumbnails[category]),
      include,
      status,
      kind: (data.kind as Kind) ?? "post",
      readingTime: typeof data.readingTime === "number" ? data.readingTime : undefined,
      video: data.video ? String(data.video) : undefined,
      originalUrl: data.originalUrl ? String(data.originalUrl) : undefined,
      originalPublisher: data.originalPublisher ? String(data.originalPublisher) : undefined,
      externalUrl: data.externalUrl ? String(data.externalUrl) : undefined,
      flowDiagram: data.flowDiagram ? String(data.flowDiagram) : undefined,
      series: data.series ? String(data.series) : undefined,
      seriesPart: Number.isInteger(data.seriesPart) ? data.seriesPart : undefined,
      raw: "",
      Component: body,
    });
  }
  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

function parseSeries(): Record<string, Series> {
  const out: Record<string, Series> = {};
  for (const path of Object.keys(seriesMods)) {
    const slug = path.split("/").pop()!.replace(/\.mdx$/, "");
    const data = seriesMods[path].frontmatter ?? {};
    out[slug] = {
      slug,
      title: data.title ? String(data.title) : slug,
      description: data.description ? String(data.description) : undefined,
    };
  }
  return out;
}

export const authors = parseAuthors();
export const allSeries = parseSeries();
export const allPosts = parsePosts();

/** Loads one post's body chunk; resolves at once if it is already loaded. */
export const preloadPostBody = (p: Post) => postBodyPreloads.get(`${p.category}/${p.slug}`)?.() ?? Promise.resolve();

/** Every body chunk, for the build-time prerender (renderToString is synchronous). */
export const preloadAllPostBodies = () => Promise.all(allPosts.map(preloadPostBody));

const onSurface = (p: Post, s: Surface) => p.include.includes(s) && p.status === "published";

/** Backward-compatible default export: blog-listed published posts. */
export const posts = allPosts.filter((p) => onSurface(p, "blog"));
export const learnPosts = allPosts.filter((p) => onSurface(p, "learn"));

export const categories = Array.from(new Set(posts.map((p) => p.category))).sort();
export const learnCategories = Array.from(new Set(learnPosts.map((p) => p.category))).sort();

/** Look up by category + slug. Returns preview content too (direct-link only). */
export const getPost = (category: string, slug: string) =>
  allPosts.find((p) => p.category === category && p.slug === slug);

export const getAuthor = (slug: string) => authors[slug];

/** Local blog route for a post (link-out entries redirect from it). */
export const blogPath = (p: Post) => `/blog/${p.category}/${p.slug}`;

/** Local route for a post on the given surface. */
export const postPath = (p: Post, surface: Surface = "blog") =>
  surface === "learn" ? `/learn/${p.category}/${p.slug}` : blogPath(p);

/** "Nov 10, 2026" (short) or "November 10, 2026" (long), always in UTC. */
export const formatPostDate = (iso: string, style: "short" | "long" = "short") =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: style,
    day: "numeric",
    timeZone: "UTC",
  });

/**
 * Up to `limit` posts from `pool` most like `post`: same category first, then
 * shared tags and authors, newest first on ties.
 */
export const relatedPosts = (post: Post, pool: Post[], limit = 3) => {
  const tags = new Set(post.tags);
  const people = new Set(post.authorSlugs);
  const score = (p: Post) =>
    (p.category === post.category ? 3 : 0) +
    p.tags.filter((t) => tags.has(t)).length +
    p.authorSlugs.filter((a) => people.has(a)).length;
  return pool
    .filter((p) => !(p.category === post.category && p.slug === post.slug))
    .map((p) => ({ p, s: score(p) }))
    .sort((a, b) => b.s - a.s || (a.p.date < b.p.date ? 1 : -1))
    .slice(0, limit)
    .map(({ p }) => p);
};

export type SeriesNav = {
  series: Series;
  /** Every part, in reading order. */
  parts: Post[];
  /** Position of the current post in `parts`. */
  index: number;
  previous?: Post;
  next?: Post;
};

const samePost = (a: Post, b: Post) => a.category === b.category && a.slug === b.slug;

/**
 * Where `post` sits in its series: the parts in `pool` plus `post` itself (so a
 * preview shows its place), ordered by `seriesPart`, then date, then title.
 * Undefined unless the series is registered and has at least two parts.
 */
export const seriesNav = (post: Post, pool: Post[], registry: Record<string, Series> = allSeries): SeriesNav | undefined => {
  const series = post.series ? registry[post.series] : undefined;
  if (!series) return undefined;
  const parts = [...pool.filter((p) => p.series === post.series && !samePost(p, post)), post];
  if (parts.length < 2) return undefined;
  const part = (p: Post) => p.seriesPart ?? Number.POSITIVE_INFINITY;
  parts.sort((a, b) => {
    if (part(a) !== part(b)) return part(a) < part(b) ? -1 : 1;
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
  const index = parts.findIndex((p) => samePost(p, post));
  return { series, parts, index, previous: parts[index - 1], next: parts[index + 1] };
};

/** "Part 2 of 3" for the post header label and the series box. */
export const seriesPosition = (nav: SeriesNav) => `Part ${nav.index + 1} of ${nav.parts.length}`;

/** Label for where a link-out entry lives: its publisher, else its hostname. */
export const externalLabel = (p: Post) => {
  if (!p.externalUrl) return undefined;
  if (p.originalPublisher) return p.originalPublisher;
  try {
    return new URL(p.externalUrl).hostname.replace(/^www\./, "");
  } catch {
    return p.externalUrl;
  }
};

export const postsByAuthor = (slug: string) =>
  posts.filter((p) => p.authorSlugs.includes(slug));

export const postsByCategory = (category: string) =>
  posts.filter((p) => p.category === category);

export const learnPostsByCategory = (category: string) =>
  learnPosts.filter((p) => p.category === category);

const titleCaseMap: Record<string, string> = {
  mlflow: "MLflow",
  ai: "AI",
};

export const formatCategory = (c: string) =>
  c
    .split("-")
    .map((w) => titleCaseMap[w.toLowerCase()] ?? w[0].toUpperCase() + w.slice(1))
    .join(" ");

/** Strip frontmatter from raw MDX for LLM/markdown export. */
export const stripFrontmatter = (raw: unknown) =>
  typeof raw === "string" ? raw.replace(/^---\n[\s\S]*?\n---\n?/, "").trim() : "";
