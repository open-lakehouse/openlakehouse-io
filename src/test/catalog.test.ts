import { describe, expect, it } from "vitest";
import { catalog, catalogTags, itemsForTag, relatedForPost, tagPath } from "@/content/catalog";
import { SEARCH_INDEX } from "@/content/search-index";
import { posts } from "@/content/content";
import { CATALOG_TYPES } from "@/lib/search-index";

describe("catalog", () => {
  it("lists each URL once", () => {
    const urls = catalog.map((i) => i.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("builds the search index from the whole catalog, one entry per URL", () => {
    expect(SEARCH_INDEX.length).toBeGreaterThan(0);
    expect(SEARCH_INDEX.every((e) => (CATALOG_TYPES as readonly string[]).includes(e.type))).toBe(true);
    expect(new Set(SEARCH_INDEX.map((e) => e.url)).size).toBe(SEARCH_INDEX.length);
  });

  it("gives talks their channel topic as a tag, so they share a tag page with that topic's posts", () => {
    const talks = itemsForTag("apache-iceberg").filter((i) => i.type === "Talk");
    const topicPosts = itemsForTag("apache-iceberg").filter((i) => i.type === "Blog post");
    expect(talks.length).toBeGreaterThan(0);
    expect(topicPosts.length).toBeGreaterThan(0);
  });

  it("has a tag page only where at least one item carries the tag", () => {
    expect(catalogTags.length).toBeGreaterThan(0);
    for (const tag of catalogTags) expect(itemsForTag(tag).length).toBeGreaterThan(0);
    expect(tagPath("apache-iceberg")).toBe("/tags/apache-iceberg");
  });

  it("ranks related items that share a tag or the category, never the post itself", () => {
    const post = posts.find((p) => p.tags.length > 0 && !p.externalUrl)!;
    const related = relatedForPost(post);
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related.some((r) => r.url === `/blog/${post.category}/${post.slug}`)).toBe(false);
    for (const r of related) {
      const sharesTag = r.tags.some((t) => post.tags.includes(t));
      expect(sharesTag || r.category === post.category).toBe(true);
    }
  });
});
