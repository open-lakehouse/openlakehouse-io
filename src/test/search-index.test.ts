import { describe, expect, it } from "vitest";
import { buildSearchIndex, relatedItems, truncateText, type CatalogItem } from "@/lib/search-index";

const item = (over: Partial<CatalogItem> & Pick<CatalogItem, "title" | "url">): CatalogItem => ({
  type: "Blog post",
  description: "",
  external: false,
  tags: [],
  ...over,
});

describe("buildSearchIndex", () => {
  it("groups entries by type in catalog type order, keeping order within a type", () => {
    const index = buildSearchIndex([
      item({ type: "Talk", title: "T1", url: "https://t/1", external: true }),
      item({ type: "Blog post", title: "B1", url: "/blog/a/1" }),
      item({ type: "Podcast", title: "P1", url: "/podcast/1" }),
      item({ type: "Blog post", title: "B2", url: "/blog/a/2" }),
    ]);
    expect(index.map((e) => e.title)).toEqual(["B1", "B2", "P1", "T1"]);
  });

  it("keeps one entry per URL, the first seen", () => {
    const index = buildSearchIndex([
      item({ title: "First", url: "/blog/a/1" }),
      item({ title: "Second", url: "/blog/a/1" }),
    ]);
    expect(index.map((e) => e.title)).toEqual(["First"]);
  });

  it("drops entries without a title", () => {
    expect(buildSearchIndex([item({ title: "   ", url: "/x" })])).toEqual([]);
  });

  it("truncates long descriptions", () => {
    const [entry] = buildSearchIndex([item({ title: "Long", url: "/x", description: "word ".repeat(100) })]);
    expect(entry.description.endsWith("…")).toBe(true);
    expect(entry.description.length).toBeLessThanOrEqual(141);
  });

  it("keeps tags and the external flag", () => {
    const [entry] = buildSearchIndex([item({ title: "Talk", url: "https://y", external: true, tags: ["spark"] })]);
    expect(entry).toMatchObject({ external: true, tags: ["spark"], url: "https://y" });
  });
});

describe("truncateText", () => {
  it("returns short text unchanged apart from whitespace", () => {
    expect(truncateText("  a   b  ")).toBe("a b");
  });

  it("cuts at a word boundary", () => {
    const out = truncateText("alpha beta gamma delta", 12);
    expect(out).toBe("alpha beta…");
  });
});

describe("relatedItems", () => {
  const pool: CatalogItem[] = [
    item({ title: "Same category, no tag", url: "/a", category: "iceberg", date: "2026-05-01" }),
    item({ title: "One shared tag", url: "/b", type: "Talk", tags: ["iceberg"], date: "2026-01-01" }),
    item({ title: "Two shared tags", url: "/c", tags: ["iceberg", "spark"], date: "2025-01-01" }),
    item({ title: "Unrelated", url: "/d", tags: ["mlflow"], date: "2026-06-01" }),
    item({ title: "Self", url: "/self", tags: ["iceberg", "spark"], category: "iceberg" }),
  ];
  const current = { url: "/self", tags: ["iceberg", "spark"], category: "iceberg" };

  it("scores shared tags above a shared category and skips unrelated items and self", () => {
    expect(relatedItems(current, pool).map((i) => i.title)).toEqual([
      "Two shared tags",
      "One shared tag",
      "Same category, no tag",
    ]);
  });

  it("gives the last slot to a talk or episode when the top picks are all articles", () => {
    const articles = [
      item({ title: "A1", url: "/a1", tags: ["iceberg", "spark"], date: "2026-05-01" }),
      item({ title: "A2", url: "/a2", tags: ["iceberg", "spark"], date: "2026-04-01" }),
      item({ title: "A3", url: "/a3", tags: ["iceberg", "spark"], date: "2026-03-01" }),
      item({ title: "Talk", url: "/t", type: "Talk", tags: ["iceberg"], date: "2026-01-01" }),
    ];
    expect(relatedItems(current, articles).map((i) => i.title)).toEqual(["A1", "A2", "Talk"]);
  });

  it("honours the limit and the exclude set", () => {
    expect(relatedItems(current, pool, 1).map((i) => i.title)).toEqual(["Two shared tags"]);
    expect(relatedItems(current, pool, 3, new Set(["/c"])).map((i) => i.title)).toEqual([
      "One shared tag",
      "Same category, no tag",
    ]);
  });
});
