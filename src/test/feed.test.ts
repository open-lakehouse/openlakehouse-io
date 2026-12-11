import { describe, expect, it } from "vitest";
import { blogFeedItems, escapeXml, renderRss, type FeedSourcePost } from "@/lib/feed";

const BASE = "https://example.com";
const channel = {
  title: "Blog",
  link: `${BASE}/blog`,
  description: "Posts",
  selfUrl: `${BASE}/feed.xml`,
};

const sources: FeedSourcePost[] = [
  {
    category: "apache-spark",
    categoryLabel: "Apache Spark",
    slug: "old",
    title: 'Old & "quoted" <tag>',
    excerpt: "Excerpt with an ampersand & more.",
    date: "2026-01-01",
    tags: ["spark"],
    authors: ["Ada Lovelace"],
  },
  {
    category: "iceberg",
    categoryLabel: "Iceberg",
    slug: "new",
    title: "New",
    date: "2026-03-01",
    tags: [],
    authors: [],
  },
  {
    category: "iceberg",
    categoryLabel: "Iceberg",
    slug: "copy",
    title: "Copy",
    excerpt: "Republished.",
    date: "2026-02-01",
    tags: [],
    authors: ["Grace Hopper"],
    originalUrl: "https://upstream.example/copy",
    originalPublisher: "Upstream",
  },
  {
    category: "getting-started",
    categoryLabel: "Getting Started",
    slug: "ext",
    title: "Ext",
    date: "2025-12-01",
    tags: [],
    authors: [],
    externalUrl: "https://ext.example/x",
  },
];

const parse = (xml: string) => new DOMParser().parseFromString(xml, "application/xml");
const byTitle = (doc: Document, title: string) =>
  Array.from(doc.querySelectorAll("item")).find((i) => i.querySelector("title")?.textContent === title)!;

describe("blogFeedItems", () => {
  const items = blogFeedItems(sources, BASE);

  it("orders newest first", () => {
    expect(items.map((i) => i.title)).toEqual(["New", "Copy", "Old & \"quoted\" <tag>", "Ext"]);
  });

  it("links a republished post to its canonical source and keeps the local URL as guid", () => {
    const copy = items.find((i) => i.title === "Copy")!;
    expect(copy.link).toBe("https://upstream.example/copy");
    expect(copy.guid).toBe(`${BASE}/blog/iceberg/copy`);
  });

  it("names the original publisher in the visible description", () => {
    const copy = items.find((i) => i.title === "Copy")!;
    expect(copy.description).toBe("Republished. Originally published by Upstream: https://upstream.example/copy");
  });

  it("links a link-out entry to its external URL", () => {
    expect(items.find((i) => i.title === "Ext")!.link).toBe("https://ext.example/x");
  });
});

describe("renderRss", () => {
  const xml = renderRss(channel, blogFeedItems(sources, BASE));
  const doc = parse(xml);

  it("is well-formed XML", () => {
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.documentElement.nodeName).toBe("rss");
  });

  it("writes one item per post", () => {
    expect(doc.querySelectorAll("channel > item")).toHaveLength(sources.length);
  });

  it("escapes markup in titles and descriptions", () => {
    expect(xml).toContain("Old &amp; &quot;quoted&quot; &lt;tag&gt;");
    expect(byTitle(doc, 'Old & "quoted" <tag>').querySelector("description")?.textContent).toBe(
      "Excerpt with an ampersand & more.",
    );
  });

  it("carries author, categories, and a pubDate in RFC 822 form", () => {
    const old = byTitle(doc, 'Old & "quoted" <tag>');
    expect(old.getElementsByTagName("dc:creator")[0]?.textContent).toBe("Ada Lovelace");
    expect(Array.from(old.querySelectorAll("category")).map((c) => c.textContent)).toEqual(["Apache Spark", "spark"]);
    expect(old.querySelector("pubDate")?.textContent).toBe("Thu, 01 Jan 2026 00:00:00 GMT");
  });

  it("sets lastBuildDate from the newest item and the self link", () => {
    expect(doc.querySelector("channel > lastBuildDate")?.textContent).toBe("Sun, 01 Mar 2026 00:00:00 GMT");
    expect(doc.getElementsByTagName("atom:link")[0]?.getAttribute("href")).toBe(`${BASE}/feed.xml`);
  });
});

describe("escapeXml", () => {
  it("escapes the five XML specials", () => {
    expect(escapeXml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;");
  });
});
