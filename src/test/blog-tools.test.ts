/**
 * The checks behind the finalize-blog-post skill (scripts/blog/lib.ts):
 * image sizes, link extraction and classification, and the per-post rules.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  checkPost,
  checkThumbnail,
  classifyLink,
  extractLinks,
  imageSize,
  matchRoute,
  type PostInput,
} from "../../scripts/blog/lib";

const post = (path: string) => readFileSync(`src/content/posts/${path}`);

/** A PNG header is enough for imageSize: signature, then IHDR width and height. */
const pngHeader = (width: number, height: number) => {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, width);
  new DataView(b.buffer).setUint32(20, height);
  return b;
};
const codes = (findings: { code: string }[]) => findings.map((f) => f.code);

describe("imageSize", () => {
  it("reads JPEG, PNG, and WebP thumbnails without decoding them", () => {
    expect(imageSize(post("unity-catalog/uc-volumes/thumbnail.jpeg"))).toEqual({ format: "jpeg", width: 1200, height: 669 });
    expect(imageSize(post("agentic/openclaw-tracing/thumbnail.png"))).toEqual({ format: "png", width: 1052, height: 586 });
    expect(imageSize(post("delta-lake/delta-4-2-released/thumbnail.webp"))).toEqual({ format: "webp", width: 1146, height: 638 });
    expect(imageSize(post("delta-lake/duckdb-delta-grows-up/thumbnail.webp"))).toEqual({ format: "webp", width: 2000, height: 1120 });
  });

  it("returns undefined for something that isn't an image", () => {
    expect(imageSize(new TextEncoder().encode("not an image at all, just text"))).toBeUndefined();
  });
});

describe("checkThumbnail", () => {
  it("passes a 1600x900 image and flags the wrong shape, size, or format", () => {
    expect(codes(checkThumbnail("thumbnail.png", pngHeader(1600, 900)))).toEqual(["thumbnail-format"]);
    expect(codes(checkThumbnail("thumbnail.png", pngHeader(1584, 583)))).toContain("thumbnail-shape");
    expect(codes(checkThumbnail("thumbnail.png", pngHeader(1200, 675)))).toContain("thumbnail-small");
    expect(codes(checkThumbnail("thumbnail.avif", new Uint8Array(64)))).toEqual(["thumbnail-format"]);
  });
});

describe("extractLinks", () => {
  it("finds markdown, reference, autolink, attribute, and bare URLs with their lines", () => {
    const body = [
      "See [the docs](https://example.org/docs \"Docs\") and [Foo](https://en.wikipedia.org/wiki/Foo_(bar)).",
      "<https://iceberg.apache.org>",
      '<a href="/blog/iceberg/x">x</a>',
      "Bare https://delta.io/blog, then a period.",
      "[ref]: https://spark.apache.org/docs",
      "[same again](https://example.org/docs)",
    ].join("\n");
    expect(extractLinks(body)).toEqual([
      { url: "https://example.org/docs", line: 1 },
      { url: "https://en.wikipedia.org/wiki/Foo_(bar)", line: 1 },
      { url: "https://iceberg.apache.org", line: 2 },
      { url: "/blog/iceberg/x", line: 3 },
      { url: "https://delta.io/blog", line: 4 },
      { url: "https://spark.apache.org/docs", line: 5 },
    ]);
  });

  it("ignores URLs in fenced and inline code", () => {
    const body = ["```bash", "curl https://in-a-fence.example/x", "```", "Run `open https://inline.example` first.", "[real](https://delta.io)"].join("\n");
    expect(extractLinks(body).map((l) => l.url)).toEqual(["https://delta.io"]);
  });
});

describe("classifyLink and matchRoute", () => {
  it("sorts links by how they are checked", () => {
    expect(classifyLink("#install").kind).toBe("anchor");
    expect(classifyLink("mailto:hi@example.org").kind).toBe("skip");
    expect(classifyLink("http://localhost:8080/ui").kind).toBe("skip");
    expect(classifyLink("https://openlakehouse.io/blog/iceberg/x#y")).toEqual({ kind: "internal", path: "/blog/iceberg/x#y" });
    expect(classifyLink("/learn")).toEqual({ kind: "internal", path: "/learn" });
    expect(classifyLink("./diagram.pdf")).toEqual({ kind: "relative", path: "./diagram.pdf" });
    expect(classifyLink("https://delta.io").kind).toBe("external");
  });

  it("matches paths against route patterns", () => {
    const routes = ["/", "/blog", "/blog/category/:category", "/blog/:category/:slug", "*"];
    expect(matchRoute("/blog/iceberg/field-guide", routes)).toEqual({ route: "/blog/:category/:slug", params: { category: "iceberg", slug: "field-guide" } });
    expect(matchRoute("/blog/category/iceberg/", routes)?.route).toBe("/blog/category/:category");
    expect(matchRoute("/nowhere/at/all", routes)).toBeUndefined();
  });
});

describe("checkPost", () => {
  const good = (): PostInput => ({
    data: {
      title: "A Good Post",
      date: new Date("2026-12-01"),
      authors: ["scott-haines"],
      excerpt: "A description long enough to be useful on a card and in search results, but short enough to read in one go.",
      tags: ["apache-spark", "streaming"],
      include: ["blog"],
      kind: "post",
    },
    body: 'import fig from "./diagram.png";\n\n## Intro\n\nText.\n\n<Figure src={fig} alt="Spark -> Delta, step by step" />\n',
    files: ["index.mdx", "thumbnail.jpg", "diagram.png"],
    readFile: (name) => (name === "thumbnail.jpg" ? jpeg1600 : pngHeader(800, 400)),
    authors: new Set(["scott-haines"]),
    series: new Set(["idiots-guide"]),
    otherParts: [{ id: "apache-spark/one", series: "idiots-guide", part: 1 }],
    today: "2026-12-10",
  });
  const jpeg1600 = (() => {
    // Smallest JPEG shape imageSize reads: SOI, then an SOF0 segment with the size.
    const b = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0]);
    new DataView(b.buffer).setUint16(7, 900);
    new DataView(b.buffer).setUint16(9, 1600);
    return b;
  })();
  const errors = (p: PostInput) => codes(checkPost(p).filter((f) => f.level === "error"));
  const warnings = (p: PostInput) => codes(checkPost(p).filter((f) => f.level === "warn"));

  it("passes a complete post", () => {
    expect(errors(good())).toEqual([]);
    expect(warnings(good())).toEqual([]);
  });

  it("requires a description, known authors, and no leftover TODOs outside code", () => {
    const p = good();
    p.data.excerpt = undefined;
    p.data.authors = ["nobody"];
    p.body += "\nTODO(import): fix this\n\nThe source's TODO says the list can go stale.\n\n```text\nTODO: in code is fine\n```\n";
    expect(errors(p)).toEqual(expect.arrayContaining(["excerpt-missing", "author-unknown", "todo"]));
    expect(checkPost(p).filter((f) => f.code === "todo")).toHaveLength(1);
  });

  it("flags drafting placeholders, but not links or code", () => {
    const p = good();
    p.body += "\nA claim. [VERIFY: the 0.11 default] More. [AUTHOR: an anecdote] And [TK].\n\nSee [the docs](https://delta.io).\n\n```rust\nlet v = vec![TK];\n```\n";
    expect(checkPost(p).filter((f) => f.code === "placeholder").map((f) => f.message)).toEqual([
      'Placeholder left in the body: "[VERIFY: the 0.11 default]"',
      'Placeholder left in the body: "[AUTHOR: an anecdote]"',
      'Placeholder left in the body: "[TK]"',
    ]);
  });

  it("checks series registration, part numbers, and clashes", () => {
    const unknown = good();
    unknown.data.series = "missing-series";
    expect(errors(unknown)).toEqual(expect.arrayContaining(["series-unknown", "series-part"]));
    const clash = good();
    clash.data.series = "idiots-guide";
    clash.data.seriesPart = 1;
    expect(errors(clash)).toEqual(["series-part-taken"]);
    clash.data.seriesPart = 2;
    expect(errors(clash)).toEqual([]);
  });

  it("flags figures without alt text, markdown images, missing imports, and unused files", () => {
    const p = good();
    p.body = 'import fig from "./diagram.png";\nimport gone from "./gone.png";\n\n<Figure src={fig} alt="TODO: describe it" />\n\n![shot](./shot.png)\n';
    p.files = ["index.mdx", "thumbnail.jpg", "diagram.png", "leftover.png"];
    expect(errors(p)).toEqual(expect.arrayContaining(["import-missing", "figure-alt", "image-markdown"]));
    expect(warnings(p)).toContain("file-unused");
  });

  it("reads alt text written as a JSX string with quotes and apostrophes inside", () => {
    const p = good();
    p.body = 'import fig from "./diagram.png";\n\n<img src={fig} alt={"Fixing the \\"Birra\\" typo updates the tacos\' row"} />\n';
    expect(errors(p)).toEqual([]);
    p.body = 'import fig from "./diagram.png";\n\n<img src={fig} alt={""} />\n';
    expect(errors(p)).toEqual(["figure-alt"]);
  });

  it("accepts colocated downloads imported with ?url", () => {
    const p = good();
    p.body += '\nimport paper from "./paper.pdf?url";\n\n<a href={paper}>Read the paper</a>\n';
    p.files = [...p.files, "paper.pdf"];
    expect(errors(p)).toEqual([]);
    expect(warnings(p)).toEqual([]);
  });

  it("enforces the republication note and link-out thumbnails", () => {
    const republished = good();
    republished.data.originalUrl = "https://example.substack.com/p/post";
    expect(errors(republished)).toEqual(expect.arrayContaining(["attribution-publisher", "attribution-note"]));
    const linkOut = good();
    linkOut.data.externalUrl = "https://example.org/post";
    linkOut.body = "";
    linkOut.files = ["index.mdx"];
    expect(errors(linkOut)).toContain("thumbnail-missing");
  });

  it("warns about unknown keys, thumbnails off the standard, and long descriptions; notes future dates", () => {
    const p = good();
    p.data.descripton = "typo";
    p.data.excerpt = "x".repeat(260);
    p.data.date = "2027-01-15";
    p.files = ["index.mdx", "thumbnail.png", "diagram.png"];
    p.readFile = (name) => (name === "thumbnail.png" ? pngHeader(1584, 583) : pngHeader(800, 400));
    expect(warnings(p)).toEqual(expect.arrayContaining(["frontmatter-unknown", "excerpt-length", "thumbnail-format", "thumbnail-shape"]));
    expect(codes(checkPost(p))).toContain("date-future");
  });
});
