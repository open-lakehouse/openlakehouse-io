// RSS 2.0 for the blog. Pure so scripts/generate-seo.ts writes public/feed.xml
// and the tests exercise the same renderer.

export type FeedItem = {
  title: string;
  /** The page's canonical: the upstream URL for a republished post, else the local page. */
  link: string;
  /** The site's own URL. Stays the same even when the canonical moves upstream. */
  guid: string;
  /** YYYY-MM-DD or ISO 8601. */
  date: string;
  description?: string;
  authors: string[];
  categories: string[];
};

export type FeedChannel = {
  title: string;
  link: string;
  description: string;
  /** Absolute URL of this feed, for the atom:link self reference. */
  selfUrl: string;
};

export type FeedSourcePost = {
  category: string;
  /** Display name for the category, e.g. "Apache Spark". */
  categoryLabel: string;
  slug: string;
  title: string;
  excerpt?: string;
  date?: string;
  tags: string[];
  authors: string[];
  originalUrl?: string;
  originalPublisher?: string;
  externalUrl?: string;
};

export const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const rfc822 = (date: string) => new Date(date).toUTCString();

/** Feed items for blog posts, newest first. Learn-only posts are left out by the caller. */
export const blogFeedItems = (posts: FeedSourcePost[], baseUrl: string): FeedItem[] =>
  posts
    .map((p): FeedItem => {
      const local = `${baseUrl}/blog/${p.category}/${p.slug}`;
      // Attribution is visible in the text, as the post page shows it.
      const attribution = p.originalUrl
        ? ` Originally published${p.originalPublisher ? ` by ${p.originalPublisher}` : ""}: ${p.originalUrl}`
        : "";
      const description = p.excerpt ? `${p.excerpt}${attribution}` : attribution.trim() || undefined;
      return {
        title: p.title,
        link: p.externalUrl ?? p.originalUrl ?? local,
        guid: local,
        date: p.date ?? "1970-01-01",
        description,
        authors: p.authors,
        categories: [p.categoryLabel, ...p.tags],
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

export const renderRss = (channel: FeedChannel, items: FeedItem[]): string => {
  const lastBuild = items[0] ? `    <lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>\n` : "";
  const body = items
    .map((item) => {
      const lines = [
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.link)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>`,
        `      <pubDate>${rfc822(item.date)}</pubDate>`,
        item.description ? `      <description>${escapeXml(item.description)}</description>` : null,
        item.authors.length ? `      <dc:creator>${escapeXml(item.authors.join(", "))}</dc:creator>` : null,
        ...item.categories.map((c) => `      <category>${escapeXml(c)}</category>`),
      ].filter(Boolean);
      return `    <item>\n${lines.join("\n")}\n    </item>\n`;
    })
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(channel.title)}</title>\n` +
    `    <link>${escapeXml(channel.link)}</link>\n` +
    `    <description>${escapeXml(channel.description)}</description>\n` +
    `    <language>en</language>\n` +
    `    <atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml" />\n` +
    lastBuild +
    body +
    `  </channel>\n</rss>\n`
  );
};
