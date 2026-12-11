/**
 * "In this episode" chapters come from a write-up's H2 headings. Their ids must
 * match rehype-slug's, because the episode page links to them as #<id>.
 */
import { describe, expect, it } from "vitest";
import { chapterHeadings } from "../../scripts/fetch-podcast";

describe("chapterHeadings", () => {
  it("takes H2 sections only, skipping frontmatter, code fences and H3s", () => {
    const mdx = [
      "---",
      'title: "A ## title"',
      "---",
      "Intro.",
      "## The week at a glance",
      "### Not a chapter",
      "```md",
      "## Not a heading either",
      "```",
      "## Iceberg 1.12: the house is framed",
    ].join("\n");
    expect(chapterHeadings(mdx)).toEqual([
      { id: "the-week-at-a-glance", title: "The week at a glance" },
      { id: "iceberg-112-the-house-is-framed", title: "Iceberg 1.12: the house is framed" },
    ]);
  });

  it("drops emphasis and keeps link text", () => {
    expect(chapterHeadings("## What *Parquet* does in [Arrow](https://arrow.apache.org)")).toEqual([
      { id: "what-parquet-does-in-arrow", title: "What Parquet does in Arrow" },
    ]);
  });

  it("suffixes repeated headings the way rehype-slug does", () => {
    expect(chapterHeadings("## Everything else\n\n## Everything else").map((c) => c.id)).toEqual([
      "everything-else",
      "everything-else-1",
    ]);
  });
});
