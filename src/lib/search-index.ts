// Pure types and builder for the site-wide catalog. The search dialog, tag
// pages and related-content rail all read the same items, so the rules for
// what is listed live here and not in the UI.

export const CATALOG_TYPES = [
  "Blog post",
  "Learn",
  "Podcast",
  "Talk",
  "Guide",
  "Reference architecture",
  "Technology",
] as const;

export type CatalogType = (typeof CATALOG_TYPES)[number];

export type CatalogItem = {
  type: CatalogType;
  title: string;
  description: string;
  /** Site path, or an absolute URL when `external` is true. */
  url: string;
  external: boolean;
  tags: string[];
  /** Blog or learn category slug, used to rank related items. */
  category?: string;
  /** ISO 8601. */
  date?: string;
  image?: string;
};

export type SearchEntry = Pick<CatalogItem, "type" | "title" | "description" | "url" | "external" | "tags">;

const MAX_DESCRIPTION = 140;

/** Collapse whitespace and cut at a word boundary with an ellipsis. */
export const truncateText = (text: string, max = MAX_DESCRIPTION) => {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const word = cut.lastIndexOf(" ");
  return `${(word > max * 0.5 ? cut.slice(0, word) : cut).replace(/[,;:.\s]+$/, "")}…`;
};

const typeRank = (t: CatalogType) => CATALOG_TYPES.indexOf(t);

/**
 * The search index: one entry per URL, grouped by type in CATALOG_TYPES order
 * and kept in the order given within each type (newest first from the catalog).
 */
export const buildSearchIndex = (items: CatalogItem[]): SearchEntry[] => {
  const seen = new Set<string>();
  const entries: SearchEntry[] = [];
  for (const item of items) {
    const title = item.title.trim();
    if (!title || seen.has(item.url)) continue;
    seen.add(item.url);
    entries.push({
      type: item.type,
      title,
      description: truncateText(item.description),
      url: item.url,
      external: item.external,
      tags: [...item.tags],
    });
  }
  return entries.sort((a, b) => typeRank(a.type) - typeRank(b.type));
};

// Articles, podcast episodes and talks read differently, so the rail mixes them.
const mediaKind = (item: CatalogItem) => (item.type === "Podcast" ? "podcast" : item.type === "Talk" ? "talk" : "article");

/**
 * Items related to `current`: each shared tag scores 2, a shared category 1.
 * Newest wins ties. Items with no overlap are left out. When the top picks are
 * all one kind, the best item of another kind takes the last slot.
 */
export const relatedItems = (
  current: Pick<CatalogItem, "url" | "tags" | "category">,
  pool: CatalogItem[],
  limit = 3,
  exclude: ReadonlySet<string> = new Set(),
): CatalogItem[] => {
  const tags = new Set(current.tags);
  const score = (item: CatalogItem) =>
    item.tags.filter((t) => tags.has(t)).length * 2 + (current.category && item.category === current.category ? 1 : 0);
  const ranked = pool
    .filter((item) => item.url !== current.url && !exclude.has(item.url))
    .map((item) => ({ item, s: score(item) }))
    .filter(({ s }) => s > 0)
    .sort((a, b) => b.s - a.s || ((a.item.date ?? "") < (b.item.date ?? "") ? 1 : (a.item.date ?? "") > (b.item.date ?? "") ? -1 : 0))
    .map(({ item }) => item);
  const top = ranked.slice(0, limit);
  const lead = top[0];
  if (limit > 1 && lead && top.length === limit && top.every((i) => mediaKind(i) === mediaKind(lead))) {
    const other = ranked.slice(limit).find((i) => mediaKind(i) !== mediaKind(lead));
    if (other) top[limit - 1] = other;
  }
  return top;
};
