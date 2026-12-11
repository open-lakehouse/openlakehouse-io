/**
 * Blog series: a post declares `series: <slug>` (registered in
 * src/content/series/<slug>.mdx) and an optional `seriesPart`. The post page
 * labels its position and links every part, with previous and next.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createElement, type ReactElement } from "react";

const fixture = vi.hoisted(() => ({
  nav: undefined as undefined | ((post: unknown) => unknown),
}));

// Real content has no series yet, so the layout test swaps in a fixture nav.
vi.mock("@/content/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/content/content")>();
  return {
    ...actual,
    seriesNav: (...args: Parameters<typeof actual.seriesNav>) =>
      fixture.nav ? fixture.nav(args[0]) : actual.seriesNav(...args),
  };
});

import { allPosts, allSeries, posts, relatedPosts, seriesNav, type Post, type SeriesNav as Nav } from "@/content/content";
import { SeriesNav } from "@/components/blog/SeriesNav";
import { PostLayout } from "@/components/PostLayout";

afterEach(() => {
  fixture.nav = undefined;
});

const registry = { guide: { slug: "guide", title: "An Example Guide", description: "Three posts, read in order." } };

const part = (slug: string, extra: Partial<Post> = {}): Post => ({
  slug,
  category: "apache-spark",
  title: `Title ${slug}`,
  date: "2026-01-01T00:00:00.000Z",
  authorSlug: "",
  authorSlugs: [],
  tags: [],
  include: ["blog"],
  status: "published",
  kind: "post",
  raw: "",
  Component: () => null,
  series: "guide",
  ...extra,
});

const titles = (nav: Nav | undefined) => nav?.parts.map((p) => p.slug);
const renderIn = (el: ReactElement) => render(createElement(MemoryRouter, null, el));

describe("seriesNav", () => {
  it("orders parts by seriesPart, then date, and links the neighbours", () => {
    const one = part("one", { seriesPart: 1, date: "2026-03-01T00:00:00.000Z" });
    const two = part("two", { seriesPart: 2, date: "2026-01-01T00:00:00.000Z" });
    const extra = part("extra", { date: "2026-02-01T00:00:00.000Z" });
    const nav = seriesNav(two, [extra, two, one], registry);
    expect(titles(nav)).toEqual(["one", "two", "extra"]);
    expect(nav?.index).toBe(1);
    expect(nav?.previous?.slug).toBe("one");
    expect(nav?.next?.slug).toBe("extra");
  });

  it("falls back to publish date when no part has a number", () => {
    const late = part("late", { date: "2026-05-01T00:00:00.000Z" });
    const early = part("early", { date: "2026-04-01T00:00:00.000Z" });
    expect(titles(seriesNav(late, [late, early], registry))).toEqual(["early", "late"]);
  });

  it("includes the current post when it is a preview outside the pool", () => {
    const published = part("published", { seriesPart: 1 });
    const preview = part("preview", { seriesPart: 2, status: "preview" });
    const nav = seriesNav(preview, [published], registry);
    expect(titles(nav)).toEqual(["published", "preview"]);
    expect(nav?.next).toBeUndefined();
  });

  it("ignores other series and needs at least two parts", () => {
    const solo = part("solo");
    expect(seriesNav(solo, [part("other", { series: "elsewhere" })], registry)).toBeUndefined();
    expect(seriesNav(part("none", { series: undefined }), [solo], registry)).toBeUndefined();
    expect(seriesNav(part("unregistered", { series: "missing" }), [part("x", { series: "missing" })], registry)).toBeUndefined();
  });
});

describe("SeriesNav", () => {
  const one = part("one", { seriesPart: 1 });
  const two = part("two", { seriesPart: 2 });
  const away = part("away", { seriesPart: 3, externalUrl: "https://example.com/away" });
  const nav = seriesNav(two, [one, two, away], registry)!;

  it("labels the position, marks the current part, and links the others", () => {
    renderIn(createElement(SeriesNav, { nav, surface: "blog" }));
    const box = screen.getByRole("navigation", { name: "An Example Guide" });
    expect(within(box).getByText("Series · Part 2 of 3")).toBeInTheDocument();
    expect(within(box).getByText("Three posts, read in order.")).toBeInTheDocument();
    const current = within(box).getByText("Title two");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.closest("a")).toBeNull();
    const list = within(box).getByRole("list");
    expect(within(list).getByRole("link", { name: "Title one" })).toHaveAttribute("href", "/blog/apache-spark/one");
    expect(within(list).getByRole("link", { name: /Title away/ })).toHaveAttribute("href", "https://example.com/away");
  });

  it("offers previous and next", () => {
    renderIn(createElement(SeriesNav, { nav, surface: "blog" }));
    expect(screen.getByRole("link", { name: /Previous\s*Title one/ })).toHaveAttribute("href", "/blog/apache-spark/one");
    expect(screen.getByRole("link", { name: /Next\s*Title away/ })).toHaveAttribute("href", "https://example.com/away");
  });
});

describe("post layout in a series", () => {
  it("labels the header, shows the series box, and keeps its parts out of Recommended", () => {
    const target = posts.find((p) => !p.externalUrl && relatedPosts(p, posts).length >= 2)!;
    const [before, after] = relatedPosts(target, posts);
    fixture.nav = (post) => ({
      series: registry.guide,
      parts: [before, post, after],
      index: 1,
      previous: before,
      next: after,
    });
    renderIn(createElement(PostLayout, { post: target, surface: "blog" }));

    expect(screen.getByRole("link", { name: "Part 2 of 3 in An Example Guide" })).toHaveAttribute("href", "#series");
    expect(screen.getByRole("navigation", { name: "An Example Guide" })).toBeInTheDocument();
    const recommended = screen.getByRole("heading", { name: "Recommended" }).parentElement!;
    expect(within(recommended).queryByText(before.title)).toBeNull();
    expect(within(recommended).queryByText(after.title)).toBeNull();
  });
});

describe("series content", () => {
  it("every series a post names is registered", () => {
    const unknown = allPosts
      .filter((p) => p.series && !allSeries[p.series])
      .map((p) => `${p.category}/${p.slug}: ${p.series}`);
    expect(unknown, "add src/content/series/<slug>.mdx").toEqual([]);
  });

  it("no two parts of a series share a number", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const p of allPosts) {
      if (!p.series || p.seriesPart === undefined) continue;
      const key = `${p.series}#${p.seriesPart}`;
      if (seen.has(key)) clashes.push(`${key}: ${seen.get(key)} and ${p.slug}`);
      else seen.set(key, p.slug);
    }
    expect(clashes).toEqual([]);
  });
});
