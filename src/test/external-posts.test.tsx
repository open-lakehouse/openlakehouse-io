/**
 * Link-out entries (frontmatter `externalUrl`, no body) are listed on the blog
 * but live on another site: cards must open the original in a new tab, and the
 * local route must point at it instead of rendering an empty article.
 */
import { describe, it, expect, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { render } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { createElement } from "react";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "@/components/ThemeProvider";

import { allPosts, posts, type Post } from "@/content/content";
import Blog from "@/pages/Blog";
import BlogPost from "@/pages/BlogPost";

// The published corpus has no link-out entries, so the behaviour under test is
// driven by a fixture. The URL has a query string so the `&` escaping in
// rendered hrefs is exercised too.
const { fixture } = vi.hoisted(() => ({
  fixture: {
    slug: "fixture-link-out",
    category: "agentic",
    title: "Fixture link-out post",
    date: "2020-01-01T00:00:00.000Z",
    authorSlug: "",
    authorSlugs: [] as string[],
    tags: [] as string[],
    include: ["blog"] as ("blog" | "learn")[],
    status: "published" as const,
    kind: "post" as const,
    externalUrl: "https://example.com/original-post?ref=fixture&utm=1",
    raw: "",
    Component: () => null,
  },
}));

// Why mock: the link-out behaviour must not depend on which posts happen to be
// link-outs in live content. The fixture is appended, not prepended, so the
// blog's featured lead post stays the real one. Everything else is real.
vi.mock("@/content/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/content/content")>();
  const withFixture = (list: Post[]) => [...list, fixture as unknown as Post];
  return {
    ...actual,
    allPosts: withFixture(actual.allPosts),
    posts: withFixture(actual.posts),
    getPost: (category: string, slug: string) =>
      withFixture(actual.allPosts).find((p) => p.category === category && p.slug === slug),
  };
});

const external = allPosts.filter((p) => p.externalUrl);
const sample = external[0];

function renderAt(path: string, routePath: string, element: JSX.Element) {
  return createElement(
    HelmetProvider,
    null,
    createElement(
      ThemeProvider,
      null,
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        createElement(Routes, null, createElement(Route, { path: routePath, element })),
      ),
    ),
  );
}

describe("link-out blog entries", () => {
  it("has at least one fixture entry", () => {
    expect(sample, "expected a post with externalUrl").toBeTruthy();
  });

  it("lists link-out entries on the blog index", () => {
    expect(posts.some((p) => p.externalUrl)).toBe(true);
  });

  it("cards open the original in a new tab", () => {
    const html = renderToString(renderAt("/blog", "/blog", createElement(Blog)));
    const href = sample.externalUrl!.replace(/&/g, "&amp;");
    expect(html).toContain(`href="${href}"`);
    expect(html).toMatch(new RegExp(`href="${href.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}"[^>]*target="_blank"`));
    expect(html).not.toContain(`href="/blog/${sample.category}/${sample.slug}"`);
  });

  it("the local route redirects to the original", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    const { container } = render(
      renderAt(`/blog/${sample.category}/${sample.slug}`, "/blog/:category/:slug", createElement(BlogPost)),
    );
    expect(replace).toHaveBeenCalledWith(sample.externalUrl);
    expect(container.querySelector(`a[href="${sample.externalUrl}"]`)).not.toBeNull();
    vi.unstubAllGlobals();
  });
});
