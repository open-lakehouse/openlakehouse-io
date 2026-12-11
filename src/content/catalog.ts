// Every public item the site can list: posts, podcast episodes, talks, guides,
// reference architectures and technology categories. The search index, tag
// pages and related-content rail are all views of this one list.
import { learnPosts, posts, postPath, type Post } from "./content";
import { episodePath, episodeTitle, episodes, writeupFor, type Episode } from "./podcast";
import { videos, type Video } from "./videos";
import { GUIDE_NAV } from "./agentic";
import { INDUSTRIES, PATTERNS, industryPath, patternPath } from "./reference-architectures";
import { TECHNOLOGY_CATEGORIES } from "./technologies";
import { relatedItems, type CatalogItem } from "@/lib/search-index";

/** The local page a post's catalog entry points at (blog route wins when on both surfaces). */
export const postCatalogUrl = (p: Post) =>
  p.externalUrl ?? postPath(p, p.include.includes("blog") ? "blog" : "learn");

const postItem = (p: Post): CatalogItem => ({
  type: p.include.includes("blog") ? "Blog post" : "Learn",
  title: p.title,
  description: p.excerpt ?? p.subtitle ?? "",
  url: postCatalogUrl(p),
  external: Boolean(p.externalUrl),
  tags: p.tags,
  category: p.category,
  date: p.date,
  image: p.thumbnail,
});

const episodeItem = (e: Episode): CatalogItem => {
  const writeup = writeupFor(e);
  return {
    type: "Podcast",
    title: episodeTitle(e),
    description: writeup?.excerpt ?? e.summary,
    url: episodePath(e),
    external: false,
    tags: writeup?.tags ?? [],
    date: e.date,
    image: e.image,
  };
};

const talkItem = (v: Video & { videoId: string }): CatalogItem => ({
  type: "Talk",
  title: v.title,
  description: v.channel,
  url: `https://www.youtube.com/watch?v=${v.videoId}`,
  external: true,
  tags: v.tags,
  date: v.publishedAt,
  image: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
});

const guideItems: CatalogItem[] = GUIDE_NAV.filter((g) => !g.href.startsWith("/reference-architectures")).map((g) => ({
  type: "Guide",
  title: g.label,
  description: g.blurb,
  url: g.href,
  external: false,
  tags: [],
}));

const architectureItems: CatalogItem[] = [
  ...PATTERNS.map((p) => ({
    type: "Reference architecture" as const,
    title: p.title,
    description: p.tagline,
    url: patternPath(p.slug),
    external: false,
    tags: [],
    date: p.updated,
  })),
  ...INDUSTRIES.map((i) => ({
    type: "Reference architecture" as const,
    title: `Data architecture for ${i.name}`,
    description: i.summary,
    url: industryPath(i.slug),
    external: false,
    tags: [],
  })),
];

const technologyItems: CatalogItem[] = Object.entries(TECHNOLOGY_CATEGORIES).map(([slug, c]) => ({
  type: "Technology",
  title: c.title,
  description: c.blurb,
  url: `/technologies/${slug}`,
  external: false,
  tags: [],
}));

const all: CatalogItem[] = [
  ...posts.map(postItem),
  ...learnPosts.filter((p) => !p.include.includes("blog")).map(postItem),
  ...episodes.map(episodeItem),
  ...videos.filter((v): v is Video & { videoId: string } => Boolean(v.videoId)).map(talkItem),
  ...guideItems,
  ...architectureItems,
  ...technologyItems,
];

// A talk can be filed under two channels; the first copy wins so tag pages and keys stay unique.
export const catalog: CatalogItem[] = all.filter((item, i) => all.findIndex((o) => o.url === item.url) === i);

/** Every tag with at least one item, sorted. Each gets a /tags/:tag page. */
export const catalogTags = Array.from(new Set(catalog.flatMap((i) => i.tags))).sort();

export const tagPath = (tag: string) => `/tags/${tag}`;

export const itemsForTag = (tag: string) => catalog.filter((i) => i.tags.includes(tag));

/** Up to `limit` catalog items related to a post, skipping its series parts. */
export const relatedForPost = (post: Post, seriesParts: Post[] = [], limit = 3) =>
  relatedItems(
    { url: postCatalogUrl(post), tags: post.tags, category: post.category },
    catalog,
    limit,
    new Set(seriesParts.map(postCatalogUrl)),
  );
